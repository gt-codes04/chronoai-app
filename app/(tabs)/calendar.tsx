import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarHeader } from '../../src/components/calendar/CalendarHeader';
import { CategoryLegend } from '../../src/components/calendar/CategoryLegend';
import { DayTimeline } from '../../src/components/calendar/DayTimeline';
import { MonthGrid } from '../../src/components/calendar/MonthGrid';
import { WeekGrid } from '../../src/components/calendar/WeekGrid';
import { WeekStrip } from '../../src/components/events/WeekStrip';
import { TAB_BAR_SPACE } from '../../src/components/navigation/constants';
import { FadeIn } from '../../src/components/ui/FadeIn';
import { IconButton } from '../../src/components/ui/IconButton';
import { Screen } from '../../src/components/ui/Screen';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { useEvents } from '../../src/store/EventsProvider';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { SyncBanner } from '../../src/components/ui/SyncBanner';
import { plural } from '../../src/utils/text';
import { useTheme } from '../../src/theme/ThemeProvider';
import { spacing } from '../../src/theme/tokens';
import type { CalendarEvent } from '../../src/types/event';
import {
  addDays,
  addMonths,
  dayKey,
  formatDuration,
  formatLongDate,
  formatWeekRange,
  isSameDay,
  isSameMonth,
  minutesBetween,
  monthYear,
  shortMonth,
  shortWeekday,
  startOfDay,
  startOfWeek,
} from '../../src/utils/date';
import { groupByDay } from '../../src/utils/schedule';

type Mode = 'month' | 'week' | 'day';

const MODES: { value: Mode; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
];

/** "Today", "Tomorrow" or "Yesterday"; nothing for other days (the title already shows the date). */
function dayWord(d: Date, now: Date): string | null {
  if (isSameDay(d, now)) return 'Today';
  if (isSameDay(d, addDays(now, 1))) return 'Tomorrow';
  if (isSameDay(d, addDays(now, -1))) return 'Yesterday';
  return null;
}

export default function CalendarScreen() {
  const router = useRouter();
  const { shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { events, status } = useEvents();
  const loading = status === 'loading' && events.length === 0;

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const today = startOfDay(now);

  const [mode, setMode] = useState<Mode>('month');
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  // The month or week being shown (moves with previous/next).
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));

  const eventsByDay = useMemo(() => groupByDay(events), [events]);
  const hasEvents = useCallback((d: Date) => eventsByDay.has(dayKey(d)), [eventsByDay]);
  const selectedEvents = eventsByDay.get(dayKey(selected)) ?? [];

  const openEvent = (e: CalendarEvent) => router.push(`/event/${e.id}`);

  const changeMode = (m: Mode) => {
    setAnchor(selected);
    setMode(m);
  };

  const step = (dir: 1 | -1) => {
    if (mode === 'month') {
      setAnchor((a) => addMonths(a, dir));
    } else if (mode === 'week') {
      setAnchor((a) => addDays(a, 7 * dir));
      setSelected((s) => addDays(s, 7 * dir));
    } else {
      const next = addDays(selected, dir);
      setSelected(next);
      setAnchor(next);
    }
  };

  const goToday = () => {
    setSelected(today);
    setAnchor(today);
  };

  const selectInMonth = (d: Date) => {
    setSelected(d);
    if (!isSameMonth(d, anchor)) setAnchor(d);
  };

  // Header text for each mode.
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i));
  const weekEvents = weekDays.flatMap((d) => eventsByDay.get(dayKey(d)) ?? []);
  const weekMinutes = weekEvents.reduce((sum, e) => sum + minutesBetween(e.start, e.end), 0);
  const monthCount = Array.from(eventsByDay.entries()).filter(([, list]) => isSameMonth(list[0].start, anchor)).reduce((n, [, list]) => n + list.length, 0);

  const header = {
    month: { title: monthYear(anchor).month, muted: String(monthYear(anchor).year), subtitle: loading ? 'Loading your events…' : monthCount ? `${plural(monthCount, 'event')} this month` : 'No events this month', prev: 'Previous month', next: 'Next month' },
    week: { title: formatWeekRange(anchor), muted: undefined, subtitle: loading ? 'Loading your events…' : weekEvents.length ? `${plural(weekEvents.length, 'event')} · ${formatDuration(weekMinutes)} booked` : 'A free week', prev: 'Previous week', next: 'Next week' },
    day: { title: `${shortWeekday(selected)}, ${selected.getDate()} ${shortMonth(selected)}`, muted: undefined, subtitle: [dayWord(selected, now), selectedEvents.length ? plural(selectedEvents.length, 'event') : 'No events'].filter(Boolean).join(' · '), prev: 'Previous day', next: 'Next day' },
  }[mode];

  const showToday =
    !isSameDay(selected, today) ||
    (mode === 'month' && !isSameMonth(anchor, today)) ||
    (mode === 'week' && !isSameDay(startOfWeek(anchor), startOfWeek(today)));

  const emptyDay = (
    <EmptyState
      loading={loading}
      title="No events"
      text={`Nothing on ${formatLongDate(selected)}. Tap below to add one, or ask ChronoAI.`}
      actionLabel="Add event"
      onAction={() => router.push({ pathname: '/event/new', params: { date: dayKey(selected) } })}
    />
  );

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: spacing.md }}>
          <FadeIn>
            <CalendarHeader
              title={header.title}
              titleMuted={header.muted}
              subtitle={header.subtitle}
              onPrev={() => step(-1)}
              onNext={() => step(1)}
              onToday={goToday}
              prevLabel={header.prev}
              nextLabel={header.next}
              showToday={showToday}
            />
          </FadeIn>

          <SyncBanner />

          <SegmentedControl options={MODES} value={mode} onChange={changeMode} accessibilityLabel="Calendar view" />

          {mode === 'month' ? (
            <FadeIn key="month" style={{ gap: spacing.md }}>
              <MonthGrid month={anchor} selected={selected} today={today} eventsByDay={eventsByDay} onSelect={selectInMonth} />
              <CategoryLegend />
              <View>
                <SectionHeader
                  title={formatLongDate(selected)}
                  subtitle={selectedEvents.length ? plural(selectedEvents.length, 'event') : undefined}
                  actionLabel="Open day"
                  onAction={() => changeMode('day')}
                />
                {selectedEvents.length ? <DayTimeline date={selected} events={selectedEvents} now={now} onEventPress={openEvent} hourHeight={52} /> : emptyDay}
              </View>
            </FadeIn>
          ) : null}

          {mode === 'week' ? (
            <FadeIn key="week" style={{ gap: spacing.md }}>
              <WeekGrid
                weekOf={anchor}
                selected={selected}
                today={today}
                now={now}
                eventsByDay={eventsByDay}
                onEventPress={openEvent}
                onSelectDay={(d) => {
                  setSelected(d);
                  setAnchor(d);
                  setMode('day');
                }}
              />
              <CategoryLegend />
            </FadeIn>
          ) : null}

          {mode === 'day' ? (
            <FadeIn key="day" style={{ gap: spacing.md }}>
              <WeekStrip
                selected={selected}
                today={today}
                weekOf={selected}
                onSelect={(d) => {
                  setSelected(d);
                  setAnchor(d);
                }}
                hasEvents={hasEvents}
              />
              {selectedEvents.length ? (
                <DayTimeline date={selected} events={selectedEvents} now={now} onEventPress={openEvent} startHour={6} endHour={23} hourHeight={60} />
              ) : (
                emptyDay
              )}
            </FadeIn>
          ) : null}
        </View>
      </Screen>

      <View style={{ position: 'absolute', right: spacing.lg, bottom: insets.bottom + TAB_BAR_SPACE + spacing.md }}>
        <IconButton icon="add" variant="primary" size={58} accessibilityLabel="Add event" onPress={() => router.push({ pathname: '/event/new', params: { date: dayKey(selected) } })} style={shadows.glow} />
      </View>
    </View>
  );
}
