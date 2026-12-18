import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CalendarEvent } from '../types/event';

// Where events are kept on the phone. Bump the version if the shape changes.
const KEY = 'chronoai:events:v1';

type StoredEvent = Omit<CalendarEvent, 'start' | 'end'> & { start: string; end: string };

/** Reads saved events; returns null the very first time the app runs. */
export async function loadEvents(): Promise<CalendarEvent[] | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw == null) return null;
  const parsed = JSON.parse(raw) as StoredEvent[];
  if (!Array.isArray(parsed)) return null;
  return parsed
    .map((e) => ({ ...e, start: new Date(e.start), end: new Date(e.end) }))
    .filter((e) => !Number.isNaN(e.start.getTime()) && !Number.isNaN(e.end.getTime()));
}

/** Saves the whole list (dates become text, e.g. "2026-12-08T15:00:00.000Z"). */
export async function saveEvents(events: CalendarEvent[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(events));
}
