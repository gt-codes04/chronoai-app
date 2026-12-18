import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '../../lib/api';
import type { CalendarEvent } from '../../types/event';
import { dayKey } from '../../utils/date';

export interface DayPlan {
  headline: string;
  priorities: { title: string; why: string }[];
  tip: string;
}

export type PlanState =
  | { status: 'loading' }
  | { status: 'ready'; plan: DayPlan; at: Date }
  | { status: 'empty' }
  | { status: 'error'; message: string };

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * The AI's plan for today. It's cached on the phone and only asked for again
 * when today's events change (or you tap refresh), to keep AI costs tiny.
 */
export function useDayPlan(todayEvents: CalendarEvent[], day: Date, enabled: boolean) {
  const [state, setState] = useState<PlanState>({ status: 'loading' });
  const key = dayKey(day);

  const payload = useMemo(
    () => ({
      date: key,
      timezone: deviceTimeZone(),
      events: todayEvents.slice(0, 40).map((e) => ({
        title: e.title.slice(0, 200),
        start: e.allDay ? null : hm(e.start),
        end: e.allDay ? null : hm(e.end),
        allDay: !!e.allDay,
        category: e.category,
        location: e.location ? e.location.slice(0, 200) : null,
      })),
    }),
    [todayEvents, key],
  );
  // Same events → same fingerprint → reuse the saved plan.
  const fingerprint = useMemo(() => JSON.stringify(payload.events), [payload]);
  const cacheKey = `chronoai:dayplan:${key}`;
  const inFlight = useRef<string | null>(null);

  const load = useCallback(
    async (force = false) => {
      if (!enabled) return;
      if (payload.events.length === 0) {
        setState({ status: 'empty' });
        return;
      }
      if (!force) {
        try {
          const raw = await AsyncStorage.getItem(cacheKey);
          const cached = raw ? (JSON.parse(raw) as { fp: string; plan: DayPlan; at: string }) : null;
          if (cached && cached.fp === fingerprint) {
            setState({ status: 'ready', plan: cached.plan, at: new Date(cached.at) });
            return;
          }
        } catch {
          /* ignore a broken cache */
        }
      }
      if (inFlight.current === fingerprint && !force) return;
      inFlight.current = fingerprint;
      setState({ status: 'loading' });
      try {
        const res = await api<{ data: DayPlan }>('POST', '/ai/daily-summary', payload);
        const at = new Date();
        setState({ status: 'ready', plan: res.data, at });
        AsyncStorage.setItem(cacheKey, JSON.stringify({ fp: fingerprint, plan: res.data, at: at.toISOString() })).catch(() => {});
      } catch (e) {
        const message =
          e instanceof ApiError
            ? e.offline
              ? "Can't reach the server for your AI summary."
              : e.code === 'AI_NOT_CONFIGURED'
                ? 'The AI is switched off on the server.'
                : e.message
            : 'Could not load your AI summary.';
        setState({ status: 'error', message });
      } finally {
        inFlight.current = null;
      }
    },
    [enabled, payload, fingerprint, cacheKey],
  );

  // Wait a moment so several quick changes cause only one AI call.
  useEffect(() => {
    const t = setTimeout(() => load(false), 600);
    return () => clearTimeout(t);
  }, [load]);

  return { state, refresh: () => load(true) };
}
