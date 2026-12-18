// The event model shared by every screen. It mirrors the backend's
// CalendarEvent so the API can replace the sample data later.

export type EventCategory = 'work' | 'personal' | 'health' | 'social';

/** How an event you create repeats. */
export type RepeatRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  category: EventCategory;
  location?: string;
  description?: string;
  attendees?: string[];
  /** Human-readable repeat summary, e.g. "Mon, Wed, Fri". */
  recurring?: string;
  /** Repeat rule for events made in the app (expanded by the event store). */
  repeat?: RepeatRule;
  allDay?: boolean;
  reminderMinutes?: number[];
  createdByAI?: boolean;
  /** True for the demo events the app starts with (removable later in Profile). */
  sample?: boolean;
}

export const CATEGORY_LABEL: Record<EventCategory, string> = {
  work: 'Work',
  personal: 'Personal',
  health: 'Health',
  social: 'Social',
};

export const CATEGORIES: EventCategory[] = ['work', 'personal', 'health', 'social'];

export const REMINDER_OPTIONS: { minutes: number; label: string; long: string }[] = [
  { minutes: 10, label: '10 min', long: '10 minutes before' },
  { minutes: 30, label: '30 min', long: '30 minutes before' },
  { minutes: 60, label: '1 hour', long: '1 hour before' },
  { minutes: 1440, label: '1 day', long: '1 day before' },
];

export function reminderLabel(minutes: number): string {
  const known = REMINDER_OPTIONS.find((o) => o.minutes === minutes);
  if (known) return known.long;
  return minutes < 60 ? `${minutes} minutes before` : `${Math.round(minutes / 60)} hours before`;
}
