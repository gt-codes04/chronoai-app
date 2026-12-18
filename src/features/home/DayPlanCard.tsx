import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { formatTime, formatTimeRange } from '../../utils/date';
import type { PlanState } from './useDayPlan';

interface DayPlanCardProps {
  state: PlanState;
  gap: { start: Date; end: Date; minutes: number } | null;
  onRefresh: () => void;
  onBlockFocus: () => void;
  onAsk: () => void;
}

/** ChronoAI's summary of your day, with priorities and a free-time action. Purple = AI. */
export function DayPlanCard({ state, gap, onRefresh, onBlockFocus, onAsk }: DayPlanCardProps) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="summary"
      style={{ backgroundColor: colors.secondarySoft, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.secondary + '40', padding: spacing.md, gap: spacing.sm }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="sparkles" size={15} color="#FFFFFF" />
        </View>
        <AppText variant="overline" style={{ flex: 1, color: colors.secondary }}>
          ChronoAI · Your day
        </AppText>
        {state.status === 'ready' || state.status === 'error' ? (
          <Pressable onPress={onRefresh} accessibilityRole="button" accessibilityLabel="Refresh AI summary" hitSlop={10}>
            <Ionicons name="refresh" size={18} color={colors.secondary} />
          </Pressable>
        ) : null}
      </View>

      {state.status === 'loading' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <ActivityIndicator size="small" color={colors.secondary} />
          <AppText color="textSecondary">Planning your day…</AppText>
        </View>
      ) : null}

      {state.status === 'empty' ? (
        <AppText style={{ fontSize: 15, lineHeight: 22 }}>Nothing planned today. A free day: tell me what you’d like to fit in.</AppText>
      ) : null}

      {state.status === 'error' ? (
        <AppText color="textSecondary" style={{ fontSize: 14, lineHeight: 20 }}>
          {state.message} Tap ↻ to try again.
        </AppText>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <AppText style={{ fontSize: 15, lineHeight: 22, fontFamily: fonts.medium }}>{state.plan.headline}</AppText>
          {state.plan.priorities.length ? (
            <View style={{ gap: 6 }}>
              {state.plan.priorities.map((p, i) => (
                <View key={`${p.title}-${i}`} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.secondary + '30', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                    <AppText variant="caption" style={{ color: colors.secondary, fontFamily: fonts.bold, fontSize: 11 }}>
                      {i + 1}
                    </AppText>
                  </View>
                  <AppText style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
                    <AppText style={{ fontSize: 14, fontFamily: fonts.semibold }}>{p.title}</AppText>
                    {p.why ? ` · ${p.why}` : ''}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
          {state.plan.tip ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Ionicons name="bulb-outline" size={16} color={colors.textSecondary} style={{ marginTop: 2 }} />
              <AppText color="textSecondary" style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>
                {state.plan.tip}
              </AppText>
            </View>
          ) : null}
        </>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap', marginTop: 2 }}>
        {gap ? (
          <Button
            label={`Block focus ${formatTime(gap.start)}`}
            icon="sparkles"
            size="sm"
            onPress={onBlockFocus}
            accessibilityHint={`You're free ${formatTimeRange(gap.start, gap.end)}`}
          />
        ) : null}
        <Button label="Ask ChronoAI" variant="ghost" size="sm" onPress={onAsk} />
      </View>
      {gap ? (
        <AppText variant="caption" color="textSecondary">{`Free ${formatTimeRange(gap.start, gap.end)}`}</AppText>
      ) : null}
    </View>
  );
}
