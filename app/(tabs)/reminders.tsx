import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '../../src/components/navigation/constants';
import { AppText } from '../../src/components/ui/AppText';
import { Button } from '../../src/components/ui/Button';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { SyncBanner } from '../../src/components/ui/SyncBanner';
import { notificationsAvailable, snoozeReminder } from '../../src/lib/notifications';
import { useEvents } from '../../src/store/EventsProvider';
import { loadDone, saveDone, useSettings } from '../../src/store/SettingsProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { fonts, radius, spacing } from '../../src/theme/tokens';
import { CATEGORY_LABEL, reminderLabel, type CalendarEvent } from '../../src/types/event';
import { addDays, formatTime, isSameDay, startOfDay } from '../../src/utils/date';

type Filter = 'all' | 'upcoming' | 'completed';
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/** When the earliest reminder for an event fires. */
const firstAlert = (e: CalendarEvent) => new Date(e.start.getTime() - Math.max(...(e.reminderMinutes ?? [0])) * 60000);

function minutesUntil(d: Date, now: Date) {
  return Math.round((d.getTime() - now.getTime()) / 60000);
}

export default function RemindersScreen() {
  const router = useRouter();
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { events, status } = useEvents();
  const loading = status === 'loading' && events.length === 0;
  const { remindersEnabled } = useSettings();
  const [filter, setFilter] = useState<Filter>('all');
  const [done, setDone] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    loadDone().then(setDone);
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const withReminders = useMemo(() => events.filter((e) => (e.reminderMinutes ?? []).length > 0), [events]);

  const today = useMemo(
    () => withReminders.filter((e) => isSameDay(e.start, now) && e.end > now && !done[e.id]).sort((a, b) => a.start.getTime() - b.start.getTime()),
    [withReminders, now, done],
  );
  const upcoming = useMemo(() => {
    const from = addDays(startOfDay(now), 1);
    const to = addDays(from, 14);
    return withReminders
      .filter((e) => e.start >= from && e.start < to && !done[e.id])
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .slice(0, 25);
  }, [withReminders, now, done]);
  const completed = useMemo(
    () =>
      events
        .filter((e) => done[e.id] || (isSameDay(e.start, now) && e.end <= now && (e.reminderMinutes ?? []).length > 0))
        .sort((a, b) => b.start.getTime() - a.start.getTime())
        .slice(0, 20),
    [events, done, now],
  );
  // The next reminder within the hour gets the orange "due soon" card.
  const dueSoon = useMemo(() => today.find((e) => e.start > now && minutesUntil(e.start, now) <= 60), [today, now]);

  const toggleDone = (e: CalendarEvent) => {
    setDone((d) => {
      const next = { ...d };
      if (next[e.id]) delete next[e.id];
      else next[e.id] = new Date().toISOString();
      saveDone(next);
      return next;
    });
  };

  const snooze = async (e: CalendarEvent) => {
    try {
      const at = await snoozeReminder(e, 10);
      Alert.alert('Snoozed', `I'll remind you again at ${formatTime(at)}.`);
    } catch (err) {
      Alert.alert("Couldn't snooze", (err as Error).message);
    }
  };

  const open = (e: CalendarEvent) => router.push(`/event/${e.id}`);
  const meta = (e: CalendarEvent) =>
    [CATEGORY_LABEL[e.category], e.recurring ? `repeats ${e.recurring.toLowerCase()}` : null, reminderLabel(Math.max(...(e.reminderMinutes ?? [0])))]
      .filter(Boolean)
      .join(' · ');

  const sectionTitle = (t: string) => (
    <AppText variant="overline" color="textSecondary" style={{ marginTop: spacing.xs }}>
      {t}
    </AppText>
  );
  const group = (children: React.ReactNode) => (
    <View style={[{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg }, shadows.card]}>{children}</View>
  );
  const empty = (text: string) => (
    <AppText color="textSecondary" style={{ padding: 14, fontSize: 14 }}>
      {text}
    </AppText>
  );

  const showToday = filter !== 'completed';
  const showUpcoming = filter !== 'completed';
  const showCompleted = filter !== 'upcoming';
  const dueToday = today.length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg, paddingBottom: TAB_BAR_SPACE + insets.bottom + spacing.md, gap: spacing.sm }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <View style={{ flex: 1 }}>
          <AppText variant="display" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32 }}>
            Reminders
          </AppText>
          <AppText color="textSecondary" style={{ fontSize: 13 }}>
            {loading ? 'Loading your events…' : `${dueToday} today${dueSoon ? ' · 1 due soon' : ''}${remindersEnabled ? '' : ' · notifications off'}`}
          </AppText>
        </View>
        <Pressable
          onPress={() => router.navigate('/profile')}
          accessibilityRole="button"
          accessibilityLabel="Notification settings"
          style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="options-outline" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <SegmentedControl
        accessibilityLabel="Filter reminders"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'completed', label: 'Completed' },
        ]}
      />

      <SyncBanner />

      {!remindersEnabled ? (
        <Pressable onPress={() => router.navigate('/profile')} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 12 }}>
          <Ionicons name="notifications-off-outline" size={18} color={colors.textSecondary} />
          <AppText style={{ flex: 1, fontSize: 13 }}>Phone notifications are off. Turn them on in Profile.</AppText>
        </Pressable>
      ) : null}

      {/* Due soon */}
      {showToday && dueSoon ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: 12 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="notifications" size={18} color="#FFFFFF" />
          </View>
          <Pressable style={{ flex: 1 }} onPress={() => open(dueSoon)} accessibilityRole="button">
            <AppText style={{ fontSize: 15, fontFamily: fonts.bold }} numberOfLines={1}>
              {dueSoon.title}
            </AppText>
            <AppText style={{ fontSize: 13, color: colors.warning, fontFamily: fonts.semibold }}>
              {`Starts in ${minutesUntil(dueSoon.start, now)} min · ${formatTime(dueSoon.start)}`}
            </AppText>
          </Pressable>
          {notificationsAvailable ? <Button label="Snooze" size="sm" variant="secondary" onPress={() => snooze(dueSoon)} /> : null}
        </View>
      ) : null}

      {showToday ? (
        <>
          {sectionTitle('TODAY')}
          {group(
            today.length
              ? today.map((e, i) => (
                  <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: 12, borderBottomWidth: i < today.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
                    <Pressable
                      onPress={() => toggleDone(e)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: false }}
                      accessibilityLabel={`Mark "${e.title}" as done`}
                      hitSlop={8}
                      style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.border }}
                    />
                    <Pressable style={{ flex: 1, gap: 2 }} onPress={() => open(e)} accessibilityRole="button">
                      <AppText style={{ fontSize: 15, fontFamily: fonts.semibold }} numberOfLines={1}>
                        {e.title}
                      </AppText>
                      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                        {meta(e)}
                      </AppText>
                    </Pressable>
                    <View style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.category[e.category] + '22' }}>
                      <AppText variant="caption" style={{ color: colors.category[e.category], fontFamily: fonts.bold }}>
                        {e.allDay ? 'All day' : formatTime(e.start)}
                      </AppText>
                    </View>
                  </View>
                ))
              : empty(loading ? 'Loading…' : 'No more reminders today.'),
          )}
        </>
      ) : null}

      {showUpcoming ? (
        <>
          {sectionTitle('UPCOMING · NEXT 2 WEEKS')}
          {group(
            upcoming.length
              ? upcoming.map((e, i) => (
                  <Pressable
                    key={e.id}
                    onPress={() => open(e)}
                    accessibilityRole="button"
                    style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: 12, borderBottomWidth: i < upcoming.length - 1 ? 1 : 0, borderBottomColor: colors.border }}
                  >
                    <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.category[e.category] + '22' }}>
                      <AppText style={{ fontSize: 10, fontFamily: fonts.bold, color: colors.category[e.category] }}>{DOW[e.start.getDay()]}</AppText>
                      <AppText style={{ fontSize: 16, lineHeight: 18, fontFamily: fonts.bold, color: colors.category[e.category] }}>{e.start.getDate()}</AppText>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText style={{ fontSize: 15, fontFamily: fonts.semibold }} numberOfLines={1}>
                        {e.title}
                      </AppText>
                      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                        {`${e.allDay ? 'All day' : formatTime(e.start)} · alert ${formatTime(firstAlert(e))}${e.recurring ? ` · ${e.recurring}` : ''}`}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                  </Pressable>
                ))
              : empty(loading ? 'Loading…' : 'Nothing with a reminder in the next two weeks.'),
          )}
        </>
      ) : null}

      {showCompleted ? (
        <>
          {sectionTitle('COMPLETED')}
          {group(
            completed.length
              ? completed.map((e, i) => (
                  <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: 12, opacity: 0.75, borderBottomWidth: i < completed.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
                    <Pressable
                      onPress={() => done[e.id] && toggleDone(e)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: true }}
                      accessibilityLabel={done[e.id] ? `Mark "${e.title}" as not done` : `${e.title}, finished`}
                      hitSlop={8}
                      style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                    </Pressable>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText style={{ fontSize: 15, fontFamily: fonts.semibold, textDecorationLine: 'line-through' }} numberOfLines={1}>
                        {e.title}
                      </AppText>
                      <AppText variant="caption" color="textSecondary">
                        {done[e.id] ? `Done at ${formatTime(new Date(done[e.id]))}` : `Ended at ${formatTime(e.end)}`}
                      </AppText>
                    </View>
                  </View>
                ))
              : empty('Nothing completed yet today.'),
          )}
        </>
      ) : null}
    </ScrollView>
  );
}
