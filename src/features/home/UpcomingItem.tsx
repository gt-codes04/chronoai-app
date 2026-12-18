import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import type { CalendarEvent } from '../../types/event';
import { formatTimeRange, relativeDayLabel, shortWeekday } from '../../utils/date';

/** Compact row for an appointment on a later day. */
export function UpcomingItem({ event, now, onPress }: { event: CalendarEvent; now: Date; onPress: () => void }) {
  const { colors } = useTheme();
  const tint = colors.category[event.category];
  const when = `${relativeDayLabel(event.start, now)} · ${formatTimeRange(event.start, event.end)}`;

  return (
    <Card onPress={onPress} accessibilityLabel={`${event.title}, ${when}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm }}>
      <View style={{ width: 48, height: 52, borderRadius: radius.md, backgroundColor: colors.categorySoft[event.category], alignItems: 'center', justifyContent: 'center' }}>
        <AppText variant="caption" style={{ color: tint, fontFamily: fonts.semibold }}>
          {shortWeekday(event.start).toUpperCase()}
        </AppText>
        <AppText variant="title" style={{ color: tint, fontSize: 20, lineHeight: 24 }}>
          {event.start.getDate()}
        </AppText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
          <AppText variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
            {event.title}
          </AppText>
          {event.createdByAI ? <Ionicons name="sparkles" size={14} color={colors.secondary} accessibilityLabel="Added by AI" /> : null}
        </View>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {when}
        </AppText>
        {event.location ? (
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {event.location}
          </AppText>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Card>
  );
}
