import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, Share, Switch, View } from 'react-native';
import { friendlyError as niceError } from '../../src/lib/errors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../src/components/ui/AppText';
import { AvatarGroup } from '../../src/components/ui/Avatar';
import { Button } from '../../src/components/ui/Button';
import type { IconName } from '../../src/components/ui/Button';
import { PressableScale } from '../../src/components/ui/PressableScale';
import { useEvents } from '../../src/store/EventsProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { fonts, radius, spacing } from '../../src/theme/tokens';
import { CATEGORY_LABEL, REMINDER_OPTIONS, reminderLabel } from '../../src/types/event';
import { formatDuration, formatTimeRange, minutesBetween, relativeDayLabel } from '../../src/utils/date';

function InfoRow({ icon, label, divider, children }: { icon: IconName; label: string; divider?: boolean; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: 14, borderBottomWidth: divider ? 1 : 0, borderBottomColor: colors.border }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="caption" color="textSecondary">
          {label}
        </AppText>
        {children}
      </View>
    </View>
  );
}

export default function EventDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { getEvent, updateEvent, deleteEvent } = useEvents();
  const event = id ? getEvent(String(id)) : undefined;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!event) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg }}>
        <Ionicons name="calendar-clear-outline" size={40} color={colors.textSecondary} />
        <AppText variant="title">Event not found</AppText>
        <AppText color="textSecondary" style={{ textAlign: 'center' }}>
          It may have been deleted.
        </AppText>
        <Button label="Go back" onPress={goBack} variant="secondary" />
      </View>
    );
  }

  const tint = colors.category[event.category];
  const when = event.allDay ? 'All day' : formatTimeRange(event.start, event.end);
  const repeats = event.recurring;
  const reminders = event.reminderMinutes ?? [];

  const toggleReminder = (m: number, on: boolean) => {
    const next = on ? [...reminders, m].sort((a, b) => a - b) : reminders.filter((x) => x !== m);
    updateEvent(event.id, { reminderMinutes: next }).catch((e) => Alert.alert("Couldn't update reminders", niceError(e)));
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete this event?',
      repeats ? `"${event.title}" repeats. This deletes every repeat, and can't be undone.` : `"${event.title}" will be removed. This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteEvent(event.id);
              goBack();
            } catch (e) {
              Alert.alert("Couldn't delete", niceError(e));
            }
          },
        },
      ],
    );
  };

  const share = () => {
    const lines = [event.title, `${relativeDayLabel(event.start)} · ${when}`, event.location, event.description].filter(Boolean);
    Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const headerButton = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name={icon} size={20} color="#FFFFFF" />
    </Pressable>
  );

  const pill = (children: React.ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill }}>
      {children}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        {/* Coloured header */}
        <View
          style={{
            backgroundColor: tint,
            paddingTop: insets.top + spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.xl,
            borderBottomLeftRadius: radius.xl,
            borderBottomRightRadius: radius.xl,
            overflow: 'hidden',
            gap: spacing.md,
          }}
        >
          <View style={{ position: 'absolute', right: -50, top: -30, width: 180, height: 180, borderRadius: 90, borderWidth: 26, borderColor: 'rgba(255,255,255,0.08)' }} />
          <View style={{ position: 'absolute', left: -40, bottom: -80, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.12)' }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {headerButton('chevron-back', 'Back', goBack)}
            {headerButton('share-outline', 'Share event', share)}
          </View>

          <View style={{ gap: spacing.xs }}>
            <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
              {pill(<AppText variant="caption" style={{ color: '#FFFFFF', fontFamily: fonts.bold }}>{CATEGORY_LABEL[event.category]}</AppText>)}
              {event.createdByAI
                ? pill(
                    <>
                      <Ionicons name="sparkles" size={12} color="#FFFFFF" />
                      <AppText variant="caption" style={{ color: '#FFFFFF', fontFamily: fonts.bold }}>
                        Created with AI
                      </AppText>
                    </>,
                  )
                : null}
            </View>
            <AppText variant="display" accessibilityRole="header" style={{ color: '#FFFFFF', fontSize: 28, lineHeight: 34 }}>
              {event.title}
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="calendar-outline" size={16} color="#FFFFFF" />
                <AppText variant="label" style={{ color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 14 }}>
                  {relativeDayLabel(event.start)}
                </AppText>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="time-outline" size={16} color="#FFFFFF" />
                <AppText variant="label" style={{ color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 14 }}>
                  {when}
                  {event.allDay ? '' : `  ·  ${formatDuration(minutesBetween(event.start, event.end))}`}
                </AppText>
              </View>
            </View>
          </View>
        </View>

        <View style={{ padding: spacing.lg, paddingTop: spacing.md, gap: spacing.sm }}>
          {/* Location, people, repeat */}
          {event.location || event.attendees?.length || repeats ? (
            <View style={[{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg }, shadows.card]}>
              {event.location ? (
                <InfoRow icon="location-outline" label="Location" divider={!!(event.attendees?.length || repeats)}>
                  <AppText variant="bodyStrong">{event.location}</AppText>
                </InfoRow>
              ) : null}
              {event.attendees?.length ? (
                <InfoRow icon="people-outline" label="Attendees" divider={!!repeats}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <AvatarGroup names={event.attendees} />
                    <AppText variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                      {event.attendees.join(', ')}
                    </AppText>
                  </View>
                </InfoRow>
              ) : null}
              {repeats ? (
                <InfoRow icon="repeat-outline" label="Repeats">
                  <AppText variant="bodyStrong">{repeats}</AppText>
                </InfoRow>
              ) : null}
            </View>
          ) : null}

          {/* Description */}
          {event.description ? (
            <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14, gap: 6 }}>
              <AppText variant="caption" color="textSecondary">
                Description
              </AppText>
              <AppText>{event.description}</AppText>
            </View>
          ) : null}

          {/* Reminders */}
          <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 6 }}>
            <View style={{ paddingVertical: spacing.xs }}>
              <AppText variant="bodyStrong" style={{ fontFamily: fonts.bold }}>
                Reminders
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Your phone will notify you at each time switched on.
              </AppText>
            </View>
            {REMINDER_OPTIONS.map((o, i) => {
              const on = reminders.includes(o.minutes);
              return (
                <View
                  key={o.minutes}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, borderTopWidth: 1, borderTopColor: colors.border }}
                >
                  <Ionicons name={on ? 'notifications' : 'notifications-outline'} size={18} color={on ? colors.warning : colors.textSecondary} />
                  <AppText variant="body" style={{ flex: 1, marginLeft: 10, fontFamily: fonts.medium }}>
                    {reminderLabel(o.minutes)}
                  </AppText>
                  <Switch
                    value={on}
                    onValueChange={(v) => toggleReminder(o.minutes, v)}
                    accessibilityLabel={reminderLabel(o.minutes)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Delete · Edit */}
      <View style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + spacing.md, flexDirection: 'row', gap: 10 }}>
        <PressableScale
          onPress={confirmDelete}
          accessibilityRole="button"
          accessibilityLabel="Delete event"
          style={{
            flex: 1,
            minHeight: 54,
            borderRadius: radius.md + 2,
            borderWidth: 1.5,
            borderColor: colors.danger,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
          <AppText variant="bodyStrong" color="danger" style={{ fontFamily: fonts.bold }}>
            Delete
          </AppText>
        </PressableScale>
        <Button
          label="Edit event"
          icon="create-outline"
          onPress={() => router.push({ pathname: '/event/new', params: { id: event.id } })}
          style={[{ flex: 2, minHeight: 54, borderRadius: radius.md + 2 }, shadows.glow]}
        />
      </View>
    </View>
  );
}
