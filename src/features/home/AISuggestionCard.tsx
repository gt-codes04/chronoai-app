import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { formatTimeRange } from '../../utils/date';
import type { FreeSlot } from '../../utils/schedule';

interface AISuggestionCardProps {
  slot: FreeSlot | null;
  onAccept: () => void;
}

/** A proactive suggestion from ChronoAI. Purple is reserved for AI moments. */
export function AISuggestionCard({ slot, onAccept }: AISuggestionCardProps) {
  const { colors } = useTheme();
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const message = slot
    ? `You’re free ${formatTimeRange(slot.start, slot.end)}. Want me to block ${slot.minutes >= 90 ? '90 minutes' : '1 hour'} for focused work?`
    : 'Today is fully booked. Want me to find time for focused work tomorrow morning?';

  return (
    <View
      accessibilityRole="summary"
      style={{ backgroundColor: colors.secondarySoft, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.secondary + '40', padding: spacing.md, gap: spacing.sm }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="sparkles" size={15} color={colors.textOnPrimary} />
        </View>
        <AppText variant="overline" color="primary">
          ChronoAI suggestion
        </AppText>
      </View>
      <AppText variant="body">{message}</AppText>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        <Button label={slot ? 'Block focus time' : 'Find time'} icon="sparkles" size="sm" onPress={onAccept} />
        <Button label="Not now" variant="ghost" size="sm" onPress={() => setDismissed(true)} />
      </View>
    </View>
  );
}
