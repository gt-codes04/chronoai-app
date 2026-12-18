import type { CalendarEvent, EventCategory, RepeatRule } from '../types/event';
import { repeatLabel } from './repeat';

/** An event as the backend sends and receives it. */
export interface ApiEvent {
  id: string;
  title: string;
  description: string;
  location: string | null;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  timezone: string;
  category: EventCategory;
  color: string | null;
  recurrenceRule: string | null;
  reminderMinutes: number[];
  attendees: string[];
}

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** App repeat rule → standard calendar RRULE text. */
export function toRRule(rule: RepeatRule | undefined, start: Date): string | null {
  switch (rule) {
    case 'daily':
      return 'FREQ=DAILY';
    case 'weekdays':
      return 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
    case 'weekly':
      return `FREQ=WEEKLY;BYDAY=${DAY_CODES[start.getDay()]}`;
    case 'monthly':
      return `FREQ=MONTHLY;BYMONTHDAY=${start.getDate()}`;
    default:
      return null;
  }
}

/** RRULE text → app repeat rule (anything unfamiliar is shown as weekly). */
export function fromRRule(rrule: string | null): RepeatRule {
  if (!rrule) return 'none';
  const parts = Object.fromEntries(rrule.split(';').map((p) => p.split('=') as [string, string]));
  if (parts.FREQ === 'DAILY') return 'daily';
  if (parts.FREQ === 'MONTHLY') return 'monthly';
  if (parts.FREQ === 'WEEKLY') {
    const days = (parts.BYDAY ?? '').split(',').filter(Boolean);
    return days.length === 5 && ['MO', 'TU', 'WE', 'TH', 'FR'].every((d) => days.includes(d)) ? 'weekdays' : 'weekly';
  }
  return 'none';
}

export function fromApi(e: ApiEvent): CalendarEvent {
  const start = new Date(e.startsAt);
  const repeat = fromRRule(e.recurrenceRule);
  return {
    id: e.id,
    title: e.title,
    description: e.description || undefined,
    location: e.location ?? undefined,
    start,
    end: new Date(e.endsAt),
    allDay: e.allDay || undefined,
    category: e.category,
    repeat: repeat === 'none' ? undefined : repeat,
    recurring: repeat === 'none' ? undefined : repeatLabel(repeat, start),
    reminderMinutes: e.reminderMinutes ?? [],
    attendees: e.attendees?.length ? e.attendees : undefined,
  };
}

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** App event fields → the body for POST/PATCH /events. */
export function toApi(e: Partial<Omit<CalendarEvent, 'id'>>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (e.title !== undefined) body.title = e.title;
  if ('description' in e) body.description = e.description ?? '';
  if ('location' in e) body.location = e.location ?? null;
  if (e.start) body.startsAt = e.start.toISOString();
  if (e.end) body.endsAt = e.end.toISOString();
  if ('allDay' in e) body.allDay = !!e.allDay;
  if (e.category) body.category = e.category;
  if ('repeat' in e && e.start) body.recurrenceRule = toRRule(e.repeat, e.start);
  if (e.reminderMinutes) body.reminderMinutes = e.reminderMinutes;
  if ('attendees' in e) body.attendees = e.attendees ?? [];
  if (e.start) body.timezone = deviceTimeZone();
  return body;
}
