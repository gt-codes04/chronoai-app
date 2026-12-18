import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventCard } from '../../src/components/events/EventCard';
import { WeekStrip } from '../../src/components/events/WeekStrip';
import { TAB_BAR_SPACE } from '../../src/components/navigation/constants';
import { AppText } from '../../src/components/ui/AppText';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { FadeIn } from '../../src/components/ui/FadeIn';
import { IconButton } from '../../src/components/ui/IconButton';
import { Screen } from '../../src/components/ui/Screen';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { SyncBanner } from '../../src/components/ui/SyncBanner';
import { currentUser } from '../../src/data/sampleData';
import { DayPlanCard } from '../../src/features/home/DayPlanCard';
import { useDayPlan } from '../../src/features/home/useDayPlan';
import { handOffDraft } from '../../src/store/draftHandoff';
import { nextFreeGap } from '../../src/utils/conflicts';
import { DaySummaryCard } from '../../src/features/home/DaySummaryCard';
import { HomeHeader } from '../../src/features/home/HomeHeader';
import { UpcomingItem } from '../../src/features/home/UpcomingItem';
import { useAuth } from '../../src/store/AuthProvider';
import { useEvents } from '../../src/store/EventsProvider';
import { seriesIdOf } from '../../src/store/repeat';
import { useTheme } from '../../src/theme/ThemeProvider';
import { spacing } from '../../src/theme/tokens';
import { dayKey as dayKeyOf, isSameDay, relativeDayLabel, startOfDay } from '../../src/utils/date';
import { eventsOnDay, statusOf, summarizeDay } from '../../src/utils/schedule';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { events, status, refresh } = useEvents();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);
  const { firstName } = useAuth();

  // "Now" refreshes every minute so statuses like "Next · in 25 min" stay true.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()));
  const viewingToday = isSameDay(selectedDay, now);

  const todayEvents = useMemo(() => eventsOnDay(events, now), [events, now]);
  const dayEvents = useMemo(() => eventsOnDay(events, selectedDay), [events, selectedDay]);
  const summary = useMemo(() => summarizeDay(todayEvents, now), [todayEvents, now]);
  const gap = useMemo(() => nextFreeGap(todayEvents, now, 30), [todayEvents, now]);
  const today = useMemo(() => startOfDay(now), [now.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const { state: planState, refresh: refreshPlan } = useDayPlan(todayEvents, today, status !== 'loading');
  const blockFocus = () => {
    if (!gap) return;
    const minutes = Math.min(gap.minutes, 90);
    handOffDraft({ title: 'Focus time', start: gap.start, end: new Date(gap.start.getTime() + minutes * 60000), category: 'work', reminderMinutes: [10] });
    router.push({ pathname: '/event/new', params: { draft: '1' } });
  };
  const upcoming = useMemo(
    () =>
      events
        .filter((e) => startOfDay(e.start) > startOfDay(now))
        .sort((a, b) => a.start.getTime() - b.start.getTime())
        // A repeating event shows only its next date.
        .filter((e, i, list) => list.findIndex((x) => seriesIdOf(x.id) === seriesIdOf(e.id)) === i)
        .slice(0, 3),
    [events, now],
  );
  const busyDays = useMemo(() => new Set(events.map((e) => startOfDay(e.start).toDateString())), [events]);
  const hasEvents = useCallback((day: Date) => busyDays.has(startOfDay(day).toDateString()), [busyDays]);

  const openEvent = (id: string) => router.push(`/event/${id}`);

  return (
    <View style={{ flex: 1 }}>
      <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
        <View style={{ gap: spacing.xl }}>
          <FadeIn>
            <HomeHeader name={firstName || currentUser.firstName} now={now} onProfile={() => router.navigate('/profile')} />
          </FadeIn>

          <SyncBanner />

          <FadeIn delay={60}>
            <WeekStrip selected={selectedDay} today={now} onSelect={setSelectedDay} hasEvents={hasEvents} />
          </FadeIn>

          <FadeIn delay={120}>
            <DaySummaryCard summary={summary} now={now} onPress={() => router.navigate('/calendar')} />
          </FadeIn>

          <FadeIn delay={180}>
            <DayPlanCard state={planState} gap={gap} onRefresh={refreshPlan} onBlockFocus={blockFocus} onAsk={() => router.navigate('/assistant')} />
          </FadeIn>

          <FadeIn delay={240}>
            <SectionHeader
              title={viewingToday ? 'Today’s events' : relativeDayLabel(selectedDay, now)}
              subtitle={dayEvents.length ? `${dayEvents.length} scheduled` : undefined}
              actionLabel="Calendar"
              onAction={() => router.navigate('/calendar')}
            />
            {dayEvents.length ? (
              <View style={{ gap: spacing.sm }}>
                {dayEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    now={now}
                    status={viewingToday ? statusOf(event, dayEvents, now) : 'later'}
                    onPress={() => openEvent(event.id)}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                loading={status === 'loading'}
                icon="sunny-outline"
                title="Nothing planned"
                text="A free day. Add something, or ask ChronoAI to plan it."
                actionLabel="Add event"
                onAction={() => router.push({ pathname: '/event/new', params: { date: dayKeyOf(selectedDay) } })}
              />
            )}
          </FadeIn>

          <FadeIn delay={300}>
            <SectionHeader title="Coming up" actionLabel="See all" onAction={() => router.navigate('/calendar')} />
            <View style={{ gap: spacing.sm }}>
              {upcoming.length ? (
                upcoming.map((event) => <UpcomingItem key={event.id} event={event} now={now} onPress={() => openEvent(event.id)} />)
              ) : (
                <AppText variant="label" color="textSecondary">
                  {status === 'loading' ? 'Loading…' : 'Nothing coming up yet. Tap + to add an event.'}
                </AppText>
              )}
            </View>
          </FadeIn>
        </View>
      </Screen>

      {/* Quick add */}
      <View style={{ position: 'absolute', right: spacing.lg, bottom: insets.bottom + TAB_BAR_SPACE + spacing.md }}>
        <IconButton
          icon="add"
          variant="primary"
          size={58}
          accessibilityLabel="Quick add event"
          onPress={() => router.push({ pathname: '/event/new', params: { date: dayKeyOf(selectedDay) } })}
          style={shadows.glow}
        />
      </View>
    </View>
  );
}
