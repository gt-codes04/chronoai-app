import type { CalendarEvent, RepeatRule } from '../types/event';
import { addDays, dayKey, startOfDay } from '../utils/date';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const REPEAT_OPTIONS: RepeatRule[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];

/** "Every Friday", "Every day", "Does not repeat"… */
export function repeatLabel(rule: RepeatRule | undefined, start: Date): string {
  switch (rule) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays';
    case 'weekly':
      return `Every ${WEEKDAYS[start.getDay()]}`;
    case 'monthly':
      return `Monthly on the ${ordinal(start.getDate())}`;
    default:
      return 'Does not repeat';
  }
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${s}`;
}

function occursOn(rule: RepeatRule, first: Date, day: Date): boolean {
  if (day < startOfDay(first)) return false;
  switch (rule) {
    case 'daily':
      return true;
    case 'weekdays':
      return day.getDay() !== 0 && day.getDay() !== 6;
    case 'weekly':
      return day.getDay() === first.getDay();
    case 'monthly':
      return day.getDate() === first.getDate();
    default:
      return false;
  }
}

/** Instance ids look like "<seriesId>@2026-12-11". */
export function seriesIdOf(id: string): string {
  return id.split('@')[0];
}

/**
 * Turns repeating events into one copy per day between `from` and `to`,
 * so every screen can treat them like normal events.
 */
export function expandRepeats(events: CalendarEvent[], from: Date, to: Date): CalendarEvent[] {
  const out: CalendarEvent[] = [];
  for (const e of events) {
    if (!e.repeat || e.repeat === 'none') {
      out.push(e);
      continue;
    }
    const duration = e.end.getTime() - e.start.getTime();
    const label = repeatLabel(e.repeat, e.start);
    for (let day = startOfDay(from); day <= to; day = addDays(day, 1)) {
      if (!occursOn(e.repeat, e.start, day)) continue;
      const start = new Date(day);
      start.setHours(e.start.getHours(), e.start.getMinutes(), 0, 0);
      out.push({ ...e, id: `${e.id}@${dayKey(day)}`, start, end: new Date(start.getTime() + duration), recurring: label });
    }
  }
  return out;
}
