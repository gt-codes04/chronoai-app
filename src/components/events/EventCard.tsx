import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { CATEGORY_LABEL, type CalendarEvent } from '../../types/event';
import { formatDuration, formatIn, formatTime, formatTimeRange, minutesBetween } from '../../utils/date';
import type { EventStatus } from '../../utils/schedule';
import { AppText } from '../ui/AppText';
import { AvatarGroup } from '../ui/Avatar';
import { PressableScale } from '../ui/PressableScale';
import { Tag } from '../ui/Tag';

interface EventCardProps {
  event: CalendarEvent;
  status?: EventStatus;
  now?: Date;
  onPress?: () => void;
}

/** A timeline row: time on the left, a colour-coded card on the right. */
export function EventCard({ event, status = 'later', now = new Date(), onPress }: EventCardProps) {
  const { colors, shadows } = useTheme();
  const tint = colors.category[event.category];
  const soft = colors.categorySoft[event.category];
  const done = status === 'done';
  const live = status === 'now';
  const minutesUntil = minutesBetween(now, event.start);

  const a11y =
    `${event.title}, ${event.allDay ? 'all day' : formatTimeRange(event.start, event.end)}` +
    (event.location ? `, ${event.location}` : '') +
    (live ? ', happening now' : done ? ', finished' : '');

  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, opacity: done ? 0.55 : 1 }}>
      <View style={{ width: 62, paddingTop: spacing.sm, alignItems: 'flex-end' }}>
        <AppText variant="label" style={{ fontFamily: fonts.semibold, color: live ? tint : colors.textPrimary }}>
          {event.allDay ? 'All day' : formatTime(event.start)}
        </AppText>
        {event.allDay ? null : (
          <AppText variant="caption" color="textSecondary">
            {formatDuration(minutesBetween(event.start, event.end))}
          </AppText>
        )}
      </View>

      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        style={[
          {
            flex: 1,
            flexDirection: 'row',
            backgroundColor: live ? soft : colors.surface,
            borderRadius: radius.lg,
            borderWidth: live ? 1.5 : 1,
            borderColor: live ? tint : colors.border,
            overflow: 'hidden',
          },
          done ? null : shadows.card,
        ]}
      >
        <View style={{ width: 4, backgroundColor: tint }} />
        <View style={{ flex: 1, padding: spacing.sm + 2, gap: spacing.xxs + 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            {done ? <Ionicons name="checkmark-circle" size={16} color={colors.success} /> : null}
            <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1, textDecorationLine: done ? 'line-through' : 'none' }}>
              {event.title}
            </AppText>
            {event.createdByAI ? <Ionicons name="sparkles" size={14} color={colors.secondary} accessibilityLabel="Added by AI" /> : null}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
            <Ionicons name={event.location ? 'location-outline' : 'pricetag-outline'} size={13} color={colors.textSecondary} />
            <AppText variant="caption" color="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
              {event.location ?? CATEGORY_LABEL[event.category]}
              {event.recurring ? `  ·  Repeats ${event.recurring}` : ''}
            </AppText>
          </View>

          {(event.attendees?.length || live || status === 'next') && !done ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
              {event.attendees?.length ? <AvatarGroup names={event.attendees} /> : <View />}
              {live ? <Tag label="Now" color={colors.textOnPrimary} background={tint} /> : null}
              {status === 'next' && minutesUntil > 0 ? <Tag label={`Next · ${formatIn(minutesUntil)}`} color={tint} background={soft} /> : null}
            </View>
          ) : null}
        </View>
      </PressableScale>
    </View>
  );
}
