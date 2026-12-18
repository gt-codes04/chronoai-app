import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import type { CalendarEvent } from '../types/event';
import { addDays, startOfDay } from '../utils/date';
import { useAuth } from './AuthProvider';
import { fromApi, toApi, type ApiEvent } from './eventMapping';
import { expandRepeats, seriesIdOf } from './repeat';

/** What you fill in on the "New event" form. */
export type EventInput = Omit<CalendarEvent, 'id'>;

export type SyncStatus = 'loading' | 'ready' | 'offline';

interface EventsContextValue {
  /** Every event to show, with repeating events expanded day by day. */
  events: CalendarEvent[];
  status: SyncStatus;
  /** Plain-English reason when status is "offline". */
  syncError: string | null;
  /** Reloads events from the server (pull to refresh). */
  refresh: () => Promise<void>;
  getEvent: (id: string) => CalendarEvent | undefined;
  /** The original (series) event behind an id, used for editing. */
  getSeries: (id: string) => CalendarEvent | undefined;
  /** Saves to the server; resolves with the saved event or throws an ApiError. */
  addEvent: (input: EventInput) => Promise<CalendarEvent>;
  updateEvent: (id: string, changes: Partial<EventInput>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
}

const EventsContext = createContext<EventsContextValue | null>(null);

type Stored = Omit<CalendarEvent, 'start' | 'end'> & { start: string; end: string };
const cacheKey = (userId: string) => `chronoai:events:v2:${userId}`;

async function readCache(userId: string): Promise<CalendarEvent[] | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId));
    if (!raw) return null;
    return (JSON.parse(raw) as Stored[]).map((e) => ({ ...e, start: new Date(e.start), end: new Date(e.end) }));
  } catch {
    return null;
  }
}
function writeCache(userId: string, events: CalendarEvent[]) {
  AsyncStorage.setItem(cacheKey(userId), JSON.stringify(events)).catch(() => {});
}

/** Loads every event in the window, 200 at a time. */
async function fetchAll(): Promise<CalendarEvent[]> {
  const today = startOfDay(new Date());
  const from = encodeURIComponent(addDays(today, -90).toISOString());
  const to = encodeURIComponent(addDays(today, 400).toISOString());
  const all: ApiEvent[] = [];
  for (let offset = 0; offset < 5000; offset += 200) {
    const page = await api<{ data: ApiEvent[]; meta: { total: number } }>('GET', `/events?from=${from}&to=${to}&limit=200&offset=${offset}`);
    all.push(...page.data);
    if (all.length >= page.meta.total || page.data.length === 0) break;
  }
  return all.map(fromApi);
}

/**
 * Your events, stored in Supabase through the ChronoAI server. A copy is kept
 * on the phone so the calendar opens instantly and still shows when offline.
 */
export function EventsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<CalendarEvent[]>([]);
  const [status, setStatus] = useState<SyncStatus>('loading');
  const [syncError, setSyncError] = useState<string | null>(null);
  const currentUser = useRef<string | null>(null);

  const setAndCache = useCallback(
    (updater: (list: CalendarEvent[]) => CalendarEvent[]) => {
      setStored((list) => {
        const next = updater(list);
        if (currentUser.current) writeCache(currentUser.current, next);
        return next;
      });
    },
    [],
  );

  const refresh = useCallback(async () => {
    const uid = currentUser.current;
    if (!uid) return;
    try {
      const fresh = await fetchAll();
      if (currentUser.current !== uid) return; // logged out meanwhile
      setStored(fresh);
      writeCache(uid, fresh);
      setStatus('ready');
      setSyncError(null);
    } catch (e) {
      if (currentUser.current !== uid) return;
      setStatus('offline');
      setSyncError(e instanceof ApiError ? e.message : 'Could not load your events.');
    }
  }, []);

  // When someone logs in: show their saved copy at once, then fetch fresh data.
  useEffect(() => {
    currentUser.current = userId;
    setStored([]);
    setSyncError(null);
    if (!userId) return;
    setStatus('loading');
    readCache(userId).then((cached) => {
      if (cached && currentUser.current === userId) setStored(cached);
      refresh();
    });
  }, [userId, refresh]);

  const events = useMemo(() => {
    const today = startOfDay(new Date());
    return expandRepeats(stored, addDays(today, -90), addDays(today, 400));
  }, [stored]);

  const getSeries = useCallback((id: string) => stored.find((e) => e.id === seriesIdOf(id)), [stored]);
  const getEvent = useCallback((id: string) => events.find((e) => e.id === id) ?? getSeries(id), [events, getSeries]);

  const addEvent = useCallback(
    async (input: EventInput) => {
      const res = await api<{ data: ApiEvent }>('POST', '/events', toApi(input));
      const saved = fromApi(res.data);
      setAndCache((list) => [...list, saved]);
      setStatus('ready');
      return saved;
    },
    [setAndCache],
  );

  const updateEvent = useCallback(
    async (id: string, changes: Partial<EventInput>) => {
      const seriesId = seriesIdOf(id);
      const current = stored.find((e) => e.id === seriesId);
      // The repeat rule depends on the start date, so send both together.
      const withStart = 'repeat' in changes && !changes.start && current ? { ...changes, start: current.start, end: changes.end ?? current.end } : changes;
      const body = toApi(withStart);
      const res = await api<{ data: ApiEvent }>('PATCH', `/events/${seriesId}`, body);
      const saved = fromApi(res.data);
      setAndCache((list) => list.map((e) => (e.id === seriesId ? saved : e)));
    },
    [stored, setAndCache],
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      const seriesId = seriesIdOf(id);
      try {
        await api('DELETE', `/events/${seriesId}`);
      } catch (e) {
        // Already gone on the server? Then just remove it here too.
        if (!(e instanceof ApiError && e.status === 404)) throw e;
      }
      setAndCache((list) => list.filter((e) => e.id !== seriesId));
    },
    [setAndCache],
  );

  const value = useMemo(
    () => ({ events, status, syncError, refresh, getEvent, getSeries, addEvent, updateEvent, deleteEvent }),
    [events, status, syncError, refresh, getEvent, getSeries, addEvent, updateEvent, deleteEvent],
  );

  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>;
}

export function useEvents(): EventsContextValue {
  const ctx = useContext(EventsContext);
  if (!ctx) throw new Error('useEvents must be used inside <EventsProvider>');
  return ctx;
}
