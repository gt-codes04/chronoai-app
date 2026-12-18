import type { CalendarEvent } from '../types/event';
import { isSameDay } from './date';

// Little words that don't make two titles different ("Gym" = "The gym").
const FILLER = new Set(['a', 'an', 'the', 'with', 'and', 'my', 'at', 'to', 'for', 'on', 'of', 'in', 'session', 'appointment', 'appt', 'meeting', 'call']);

function words(title: string): Set<string> {
  const list = title
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    // "mums" = "mum", "meetings" = "meeting"
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
  const meaningful = list.filter((w) => !FILLER.has(w));
  return new Set(meaningful.length ? meaningful : list);
}

/** True when two titles name the same thing ("Gym" ~ "gym session", "Meeting with Rahul" ~ "Rahul meeting"). */
export function similarTitles(a: string, b: string): boolean {
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return false;
  let shared = 0;
  A.forEach((w) => B.has(w) && shared++);
  const smaller = Math.min(A.size, B.size);
  return shared / smaller >= 0.6 && shared >= 1;
}

/**
 * An existing event that looks like the same one: similar title, same day,
 * and starting within an hour (or both all-day).
 */
export function findDuplicate(events: CalendarEvent[], draft: { title: string; start: Date; allDay?: boolean }): CalendarEvent | undefined {
  return events.find((e) => {
    if (!isSameDay(e.start, draft.start)) return false;
    if (!similarTitles(e.title, draft.title)) return false;
    if (e.allDay || draft.allDay) return !!e.allDay === !!draft.allDay;
    return Math.abs(e.start.getTime() - draft.start.getTime()) <= 60 * 60000;
  });
}
