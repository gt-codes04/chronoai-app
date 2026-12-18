// Small, dependency-free date helpers (locale-independent output).

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Monday of the week containing d. */
export function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  return addDays(x, -((x.getDay() + 6) % 7));
}

/** "3:00 PM" */
export function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "3:00 – 4:00 PM" (drops the repeated AM/PM when both match) */
export function formatTimeRange(start: Date, end: Date): string {
  const a = formatTime(start);
  const b = formatTime(end);
  if (a.slice(-2) === b.slice(-2)) return `${a.slice(0, -3)} – ${b}`;
  return `${a} – ${b}`;
}

/** "Thursday, 3 December" */
export function formatLongDate(d: Date): string {
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Thu" */
export function shortWeekday(d: Date): string {
  return DAYS[d.getDay()].slice(0, 3);
}

/** "Dec" */
export function shortMonth(d: Date): string {
  return MONTHS[d.getMonth()].slice(0, 3);
}

/** "Today", "Tomorrow", else "Sat, 5 Dec" */
export function relativeDayLabel(d: Date, now: Date = new Date()): string {
  if (isSameDay(d, now)) return 'Today';
  if (isSameDay(d, addDays(now, 1))) return 'Tomorrow';
  return `${shortWeekday(d)}, ${d.getDate()} ${shortMonth(d)}`;
}

export function minutesBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 60000);
}

/** 75 -> "1h 15m", 45 -> "45m", 120 -> "2h" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** "in 25 min", "in 1h 25m" */
export function formatIn(minutes: number): string {
  return minutes < 60 ? `in ${minutes} min` : `in ${formatDuration(minutes)}`;
}

export function greetingFor(d: Date): string {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ---- Calendar helpers (step 6) ----

/** Stable key for a calendar day, e.g. "2026-12-03". */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

/** Adds months, clamping the day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(d: Date, months: number): Date {
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), lastDay));
  return target;
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/**
 * The weeks shown for a month view, Monday first. Always whole weeks
 * (5 or 6 rows), including days from the previous and next month.
 */
export function monthGrid(d: Date): Date[][] {
  const first = startOfMonth(d);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  let cursor = startOfWeek(first);
  const weeks: Date[][] = [];
  while (cursor <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

/** { month: "December", year: 2026 } */
export function monthYear(d: Date): { month: string; year: number } {
  return { month: MONTHS[d.getMonth()], year: d.getFullYear() };
}

/** "30 Nov – 6 Dec" for the week containing d. */
export function formatWeekRange(d: Date): string {
  const mon = startOfWeek(d);
  const sun = addDays(mon, 6);
  const left = mon.getMonth() === sun.getMonth() ? `${mon.getDate()}` : `${mon.getDate()} ${shortMonth(mon)}`;
  return `${left} – ${sun.getDate()} ${shortMonth(sun)}`;
}

/** 9 -> "9 AM", 13 -> "1 PM", 0 -> "12 AM" */
export function hourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Hours since midnight as a decimal: 9:30 -> 9.5 */
export function hoursOfDay(d: Date): number {
  return d.getHours() + d.getMinutes() / 60;
}
