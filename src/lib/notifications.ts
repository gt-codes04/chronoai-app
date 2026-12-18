import type * as NotificationsModule from 'expo-notifications';
import { Platform } from 'react-native';
import type { CalendarEvent } from '../types/event';
import { formatTime } from '../utils/date';

// Load the notifications library safely: if it can't load (for example a
// version mismatch in Expo Go), the rest of the app keeps working.
let N: typeof NotificationsModule | null = null;
export let notificationsLoadError: string | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  N = require('expo-notifications');
} catch (e) {
  notificationsLoadError = String((e as Error)?.message ?? e);
  console.warn('[reminders] notifications unavailable:', notificationsLoadError);
}
export const notificationsAvailable = N !== null;

function lib(): typeof NotificationsModule {
  if (!N) throw new Error(`Notifications are unavailable: ${notificationsLoadError}`);
  return N;
}

// Show reminders as a banner with sound even while the app is open.
N?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Calls `onTap(eventId)` when a reminder is tapped (also the one that opened the app). Returns an unsubscribe. */
export function onReminderTap(onTap: (eventId: string) => void): () => void {
  if (!N) return () => {};
  const handle = (r: NotificationsModule.NotificationResponse | null | undefined) => {
    const id = r?.notification.request.content.data?.eventId;
    if (typeof id === 'string') onTap(id);
  };
  N.getLastNotificationResponseAsync().then(handle).catch(() => {});
  const sub = N.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}

const CHANNEL_ID = 'reminders';
let channelReady: Promise<string | undefined> | null = null;

/** Android needs a "channel" for notifications; returns its id, or undefined if it couldn't be made. */
function ensureChannel(): Promise<string | undefined> {
  if (Platform.OS !== 'android' || !N) return Promise.resolve(undefined);
  if (!channelReady) {
    channelReady = lib().setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Event reminders',
      importance: lib().AndroidImportance.HIGH,
    })
      .then(() => CHANNEL_ID)
      // Some Expo Go versions fail here; the default channel still works.
      .catch(() => undefined);
  }
  return channelReady;
}

export type PermissionState = 'granted' | 'denied' | 'undetermined';

/** Asks for notification permission the first time; later calls just report it. */
export async function ensurePermission(): Promise<PermissionState> {
  try {
    const current = await lib().getPermissionsAsync();
    if (current.granted) return 'granted';
    if (!current.canAskAgain) return 'denied';
    const asked = await lib().requestPermissionsAsync();
    return asked.granted ? 'granted' : 'denied';
  } catch {
    return 'undetermined';
  }
}

function minutesText(m: number): string {
  if (m === 0) return 'Starting now';
  if (m < 60) return `Starts in ${m} min`;
  if (m < 1440) return `Starts in ${Math.round(m / 60)} hour${m >= 120 ? 's' : ''}`;
  return m === 1440 ? 'Tomorrow' : `In ${Math.round(m / 1440)} days`;
}

/** Most phones cap scheduled alarms per app, so keep the nearest ones. */
const MAX_SCHEDULED = 60;
const LOOKAHEAD_DAYS = 30;

/**
 * Replaces all scheduled reminders with fresh ones for the given events
 * (repeating events already expanded). Called whenever events change.
 */
export interface ScheduleReport {
  /** Upcoming reminder times found in your events (next 30 days). */
  found: number;
  scheduled: number;
  firstError?: string;
  at: Date;
}
/** The result of the most recent scheduling run (shown on Profile). */
export let lastReport: ScheduleReport | null = null;

export async function scheduleReminders(events: CalendarEvent[]): Promise<number> {
  if (!N) {
    lastReport = { found: 0, scheduled: 0, firstError: notificationsLoadError ?? 'Notifications unavailable', at: new Date() };
    return 0;
  }
  const now = Date.now();
  const until = now + LOOKAHEAD_DAYS * 86400000;

  const jobs: { at: Date; event: CalendarEvent; minutes: number }[] = [];
  for (const event of events) {
    for (const minutes of event.reminderMinutes ?? []) {
      const at = event.start.getTime() - minutes * 60000;
      if (at > now + 5000 && at < until) jobs.push({ at: new Date(at), event, minutes });
    }
  }
  jobs.sort((a, b) => a.at.getTime() - b.at.getTime());

  await lib().cancelAllScheduledNotificationsAsync().catch(() => {});
  const channelId = await ensureChannel();

  let count = 0;
  let firstError: string | undefined;
  for (const { at, event, minutes } of jobs.slice(0, MAX_SCHEDULED)) {
    const when = event.allDay ? 'All day' : formatTime(event.start);
    try {
      await lib().scheduleNotificationAsync({
        content: {
          title: event.title,
          body: [minutesText(minutes), when, event.location].filter(Boolean).join(' · '),
          data: { eventId: event.id },
          sound: true,
        },
        trigger: { type: lib().SchedulableTriggerInputTypes.DATE, date: at, ...(channelId ? { channelId } : {}) },
      });
      count++;
    } catch (err) {
      console.warn('[reminders] could not schedule', event.title, err);
      firstError ??= String((err as Error)?.message ?? err);
    }
  }
  lastReport = { found: jobs.length, scheduled: count, firstError, at: new Date() };
  return count;
}

/** Removes every scheduled reminder (used on log out). */
export function cancelAllReminders(): Promise<void> {
  if (!N) return Promise.resolve();
  return lib().cancelAllScheduledNotificationsAsync().catch(() => {});
}

/** For the Profile screen's check: permission + how many reminders are waiting. */
export async function reminderStatus(): Promise<{ permission: PermissionState; scheduled: number; next?: Date }> {
  let permission: PermissionState = 'undetermined';
  try {
    const p = await lib().getPermissionsAsync();
    permission = p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    /* keep undetermined */
  }
  let scheduled = 0;
  let next: Date | undefined;
  try {
    const list = await lib().getAllScheduledNotificationsAsync();
    scheduled = list.length;
    const times = list
      .map((n) => {
        const t = n.trigger as { value?: number; date?: number | string } | null;
        const v = t?.value ?? t?.date;
        return v ? new Date(v) : null;
      })
      .filter((d): d is Date => !!d && !Number.isNaN(d.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());
    next = times[0];
  } catch {
    /* ignore */
  }
  return { permission, scheduled, next };
}

/** Sends a test notification in `seconds` seconds. Throws with the reason if it can't. */
export async function sendTestNotification(seconds = 10): Promise<void> {
  const permission = await ensurePermission();
  if (permission !== 'granted') throw new Error('Notifications are not allowed for Expo Go. Turn them on in your phone settings.');
  const channelId = await ensureChannel();
  await lib().scheduleNotificationAsync({
    content: { title: 'ChronoAI test', body: 'Reminders are working.', sound: true },
    trigger: {
      type: lib().SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
      ...(channelId ? { channelId } : {}),
    },
  });
}

/** Same method as event reminders (an exact date), so it tests the real path. */
export async function sendDatedTest(minutes = 2): Promise<Date> {
  const permission = await ensurePermission();
  if (permission !== 'granted') throw new Error('Notifications are not allowed for Expo Go. Turn them on in your phone settings.');
  const channelId = await ensureChannel();
  const at = new Date(Date.now() + minutes * 60000);
  await lib().scheduleNotificationAsync({
    content: { title: 'ChronoAI 2-minute test', body: `Scheduled for ${formatTime(at)}. Reminders work on this phone.`, sound: true },
    trigger: { type: lib().SchedulableTriggerInputTypes.DATE, date: at, ...(channelId ? { channelId } : {}) },
  });
  return at;
}

/** "Snooze": one extra reminder for this event in `minutes` minutes. */
export async function snoozeReminder(event: CalendarEvent, minutes = 10): Promise<Date> {
  const permission = await ensurePermission();
  if (permission !== 'granted') throw new Error('Notifications are not allowed for this app. Turn them on in your phone settings.');
  const channelId = await ensureChannel();
  const at = new Date(Date.now() + minutes * 60000);
  await lib().scheduleNotificationAsync({
    content: {
      title: event.title,
      body: `Snoozed reminder · ${event.allDay ? 'All day' : formatTime(event.start)}${event.location ? ` · ${event.location}` : ''}`,
      data: { eventId: event.id },
      sound: true,
    },
    trigger: { type: lib().SchedulableTriggerInputTypes.DATE, date: at, ...(channelId ? { channelId } : {}) },
  });
  return at;
}
