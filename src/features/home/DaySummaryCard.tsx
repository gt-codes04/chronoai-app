import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { PressableScale } from '../../components/ui/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { formatDuration, formatIn, formatTime, minutesBetween } from '../../utils/date';
import type { DaySummary } from '../../utils/schedule';

const onBrand = '#FFFFFF';
const onBrandMuted = 'rgba(255,255,255,0.78)';

/** The indigo hero card: today's load, progress and what's next. */
export function DaySummaryCard({ summary, now, onPress }: { summary: DaySummary; now: Date; onPress: () => void }) {
  const { colors, shadows } = useTheme();
  const progress = summary.total ? summary.done / summary.total : 0;
  const focus = summary.current ?? summary.next;

  let focusLabel = 'All done for today';
  let focusDetail = 'Nothing else scheduled. Enjoy your evening.';
  if (summary.current) {
    focusLabel = `Now · ${summary.current.title}`;
    focusDetail = `Until ${formatTime(summary.current.end)}`;
  } else if (summary.next) {
    focusLabel = `Next · ${summary.next.title}`;
    focusDetail = `${formatTime(summary.next.start)} · ${formatIn(minutesBetween(now, summary.next.start))}`;
  }

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Today: ${summary.total} events, ${summary.done} done. ${focusLabel}, ${focusDetail}`}
      style={[{ backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md, overflow: 'hidden' }, shadows.glow]}
    >
      {/* Soft decorative rings (identity shape, not a gradient). */}
      <View pointerEvents="none" style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, borderWidth: 24, borderColor: 'rgba(255,255,255,0.08)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: 30, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(139,124,255,0.35)' }} />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <AppText variant="overline" style={{ color: onBrandMuted }}>
            Today’s schedule
          </AppText>
          <AppText variant="display" style={{ color: onBrand }}>
            {summary.total} {summary.total === 1 ? 'event' : 'events'}
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="heading" style={{ color: onBrand }}>
            {formatDuration(summary.bookedMinutes)}
          </AppText>
          <AppText variant="caption" style={{ color: onBrandMuted }}>
            booked
          </AppText>
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden', flexDirection: 'row' }}>
          <View style={{ flex: progress, height: 8, borderRadius: 4, backgroundColor: onBrand }} />
          <View style={{ flex: 1 - progress }} />
        </View>
        <AppText variant="caption" style={{ color: onBrandMuted }}>
          {summary.done} of {summary.total} done
        </AppText>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.md, padding: spacing.sm }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={focus ? 'time-outline' : 'checkmark-done'} size={18} color={onBrand} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" numberOfLines={1} style={{ color: onBrand }}>
            {focusLabel}
          </AppText>
          <AppText variant="caption" numberOfLines={1} style={{ color: onBrandMuted, fontFamily: fonts.medium }}>
            {focusDetail}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={onBrandMuted} />
      </View>
    </PressableScale>
  );
}
