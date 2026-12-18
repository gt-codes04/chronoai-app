import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { cancelAllReminders, ensurePermission, notificationsAvailable, onReminderTap, scheduleReminders } from '../lib/notifications';
import { useAuth } from './AuthProvider';
import { useEvents } from './EventsProvider';
import { useSettings } from './SettingsProvider';

/**
 * Invisible helper: keeps phone notifications in step with your events,
 * and opens the right event when you tap a reminder.
 */
export function ReminderScheduler() {
  const router = useRouter();
  const { session } = useAuth();
  const { events, status } = useEvents();
  const { remindersEnabled } = useSettings();
  const permission = useRef<'granted' | 'denied' | 'undetermined' | null>(null);

  // Re-schedule (shortly after) whenever events change.
  useEffect(() => {
    if (!notificationsAvailable) return;
    if (!session || !remindersEnabled) {
      cancelAllReminders();
      return;
    }
    if (status === 'loading') return;
    const timer = setTimeout(async () => {
      if (permission.current !== 'granted') permission.current = await ensurePermission();
      if (permission.current === 'granted') await scheduleReminders(events);
    }, 800);
    return () => clearTimeout(timer);
  }, [events, status, session, remindersEnabled]);

  // Tapping a reminder opens that event.
  const handled = useRef(new Set<string>());
  useEffect(() => {
    if (!session) return;
    return onReminderTap((eventId) => {
      if (handled.current.has(eventId)) return;
      handled.current.add(eventId);
      // Small delay so the screens are ready when the app was just opened by the tap.
      setTimeout(() => router.push(`/event/${eventId}`), 400);
      setTimeout(() => handled.current.delete(eventId), 3000);
    });
  }, [session, router]);

  return null;
}
