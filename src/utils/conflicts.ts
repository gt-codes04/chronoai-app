import type { CalendarEvent } from '../types/event';
import { addDays, startOfDay } from './date';

/** Events (not all-day) that overlap [start, end). */
export function findConflicts(events: CalendarEvent[], start: Date, end: Date, ignoreId?: string): CalendarEvent[] {
  const ignore = ignoreId?.split('@')[0];
  return events
    .filter((e) => !e.allDay && e.id.split('@')[0] !== ignore && e.start < end && e.end > start)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

const STEP = 15; // minutes
const DAY_START = 7 * 60; // suggestions between 7:00 AM…
const DAY_END = 22 * 60; // …and 10:00 PM

/**
 * Up to `count` free times of the same length, closest to the requested
 * start first: same day, then the next days at a similar time.
 */
export function suggestFreeSlots(events: CalendarEvent[], start: Date, end: Date, count = 2, ignoreId?: string): { start: Date; end: Date }[] {
  const length = end.getTime() - start.getTime();
  const now = Date.now();
  const picks: { start: Date; end: Date }[] = [];

  const free = (s: Date) => {
    const e = new Date(s.getTime() + length);
    return s.getTime() > now && findConflicts(events, s, e, ignoreId).length === 0 && !picks.some((p) => p.start < e && p.end > s);
  };

  for (let dayOffset = 0; dayOffset < 7 && picks.length < count; dayOffset++) {
    const day = addDays(startOfDay(start), dayOffset);
    const target = start.getHours() * 60 + start.getMinutes();
    const candidates: number[] = [];
    for (let m = DAY_START; m + length / 60000 <= DAY_END; m += STEP) candidates.push(m);
    // Closest to the asked-for time first.
    candidates.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
    for (const m of candidates) {
      if (picks.length >= count) break;
      const s = new Date(day);
      s.setHours(0, m, 0, 0);
      if (s.getTime() === start.getTime()) continue;
      if (free(s)) picks.push({ start: s, end: new Date(s.getTime() + length) });
    }
  }
  return picks.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * The next free gap today of at least `minMinutes`, between 7 AM and 10 PM
 * and not in the past. Returns null when the rest of the day is booked.
 */
export function nextFreeGap(events: CalendarEvent[], now: Date, minMinutes = 30): { start: Date; end: Date; minutes: number } | null {
  const day = startOfDay(now);
  const open = new Date(day);
  open.setHours(0, DAY_START, 0, 0);
  const close = new Date(day);
  close.setHours(0, DAY_END, 0, 0);
  // Round "now" up to the next quarter hour.
  const q = new Date(Math.ceil(now.getTime() / (STEP * 60000)) * STEP * 60000);
  let cursor = q > open ? q : open;
  const busy = events
    .filter((e) => !e.allDay && e.end > cursor && e.start < close)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  for (const e of busy) {
    if (e.start.getTime() - cursor.getTime() >= minMinutes * 60000) {
      return { start: cursor, end: e.start, minutes: Math.round((e.start.getTime() - cursor.getTime()) / 60000) };
    }
    if (e.end > cursor) cursor = e.end;
  }
  if (close.getTime() - cursor.getTime() >= minMinutes * 60000) {
    return { start: cursor, end: close, minutes: Math.round((close.getTime() - cursor.getTime()) / 60000) };
  }
  return null;
}
