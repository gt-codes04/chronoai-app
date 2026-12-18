import React from 'react';
import { View } from 'react-native';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';

/** Small tinted label, e.g. a category or "Added by AI". */
export function Tag({ label, color, background }: { label: string; color: string; background: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: background, borderRadius: radius.pill, paddingHorizontal: spacing.xs + 2, paddingVertical: 3 }}>
      <AppText variant="caption" style={{ color, fontFamily: 'Inter_600SemiBold' }}>
        {label}
      </AppText>
    </View>
  );
}
