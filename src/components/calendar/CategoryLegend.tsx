import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { CATEGORY_LABEL, type EventCategory } from '../../types/event';
import { AppText } from '../ui/AppText';

const ORDER: EventCategory[] = ['work', 'personal', 'health', 'social'];

/** Colour key for event categories. */
export function CategoryLegend() {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.md, flexWrap: 'wrap' }}>
      {ORDER.map((c) => (
        <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.category[c] }} />
          <AppText variant="caption" color="textSecondary">
            {CATEGORY_LABEL[c]}
          </AppText>
        </View>
      ))}
    </View>
  );
}
