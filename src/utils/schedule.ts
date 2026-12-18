import type { CalendarEvent } from '../types/event';
import { dayKey, isSameDay, minutesBetween } from './date';

export type EventStatus = 'done' | 'now' | 'next' | 'later';

export interface DaySummary {
  total: number;
  done: number;
  bookedMinutes: number;
  next: CalendarEvent | null;
  current: CalendarEvent | null;
}

export function eventsOnDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  // All-day events first, then by start time.
  return events
    .filter((e) => isSameDay(e.start, day))
    .sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.getTime() - b.start.getTime());
}

/** Events with a start and end time (all-day events don't block hours). */
const timed = (events: CalendarEvent[]) => events.filter((e) => !e.allDay);

/** Where each event stands relative to "now" (done / happening / next / later). */
export function statusOf(event: CalendarEvent, dayEvents: CalendarEvent[], now: Date): EventStatus {
  if (event.allDay) return 'later';
  if (event.end <= now) return 'done';
  if (event.start <= now) return 'now';
  const next = timed(dayEvents).find((e) => e.start > now);
  return next && next.id === event.id ? 'next' : 'later';
}

export function summarizeDay(everyEvent: CalendarEvent[], now: Date): DaySummary {
  const dayEvents = timed(everyEvent);
  return {
    total: everyEvent.length,
    done: dayEvents.filter((e) => e.end <= now).length,
    bookedMinutes: dayEvents.reduce((sum, e) => sum + minutesBetween(e.start, e.end), 0),
    current: dayEvents.find((e) => e.start <= now && e.end > now) ?? null,
    next: dayEvents.find((e) => e.start > now) ?? null,
  };
}

export interface FreeSlot {
  start: Date;
  end: Date;
  minutes: number;
}

/**
 * First free gap of at least `minMinutes` between now and `dayEndHour` today.
 * Powers the AI suggestion card ("You're free 4:00 – 5:30 PM…").
 */
export function findFreeSlot(dayEvents: CalendarEvent[], now: Date, minMinutes = 60, dayEndHour = 20): FreeSlot | null {
  const dayEnd = new Date(now);
  dayEnd.setHours(dayEndHour, 0, 0, 0);

  // Start from the next quarter hour.
  let cursor = new Date(now);
  cursor.setSeconds(0, 0);
  cursor.setMinutes(Math.ceil(cursor.getMinutes() / 15) * 15);

  for (const e of timed(dayEvents).sort((a, b) => a.start.getTime() - b.start.getTime())) {
    if (e.end <= cursor) continue;
    if (e.start > cursor) {
      const gap = minutesBetween(cursor, e.start);
      if (gap >= minMinutes) return { start: cursor, end: e.start, minutes: gap };
    }
    if (e.end > cursor) cursor = new Date(e.end);
  }
  if (cursor < dayEnd) {
    const gap = minutesBetween(cursor, dayEnd);
    if (gap >= minMinutes) return { start: cursor, end: dayEnd, minutes: gap };
  }
  return null;
}

// ---- Calendar layout (step 6) ----

/** Groups events by day key for fast lookups in month and week views. */
export function groupByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  for (const e of [...events].sort((a, b) => a.start.getTime() - b.start.getTime())) {
    const key = dayKey(e.start);
    const list = map.get(key);
    if (list) list.push(e);
    else map.set(key, [e]);
  }
  return map;
}

export interface PositionedEvent {
  event: CalendarEvent;
  /** Which side-by-side lane this event sits in (0-based). */
  lane: number;
  /** How many lanes its overlap group needs. */
  lanes: number;
}

/**
 * Places overlapping events side by side, like Google Calendar:
 * events that overlap share the width; others take the full width.
 */
export function layoutDayEvents(events: CalendarEvent[]): PositionedEvent[] {
  const sorted = timed(events).sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());
  const result: PositionedEvent[] = [];
  let group: PositionedEvent[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -Infinity;

  const closeGroup = () => {
    const lanes = Math.max(1, laneEnds.length);
    for (const p of group) p.lanes = lanes;
    result.push(...group);
    group = [];
    laneEnds = [];
  };

  for (const event of sorted) {
    const start = event.start.getTime();
    if (start >= groupEnd && group.length) closeGroup();
    let lane = laneEnds.findIndex((end) => end <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(event.end.getTime());
    } else {
      laneEnds[lane] = event.end.getTime();
    }
    group.push({ event, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, event.end.getTime());
  }
  if (group.length) closeGroup();
  return result;
}
