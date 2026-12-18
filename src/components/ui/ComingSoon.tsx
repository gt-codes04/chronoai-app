import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import type { IconName } from './Button';
import { Screen } from './Screen';

/** Placeholder for screens designed in later steps, so navigation already works. */
export function ComingSoon({ title, icon, description, withTabBar = true }: { title: string; icon: IconName; description: string; withTabBar?: boolean }) {
  const { colors } = useTheme();
  return (
    <Screen scroll={false} withTabBar={withTabBar} contentStyle={{ alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
      <View style={{ width: 72, height: 72, borderRadius: radius.xl, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      <AppText color="textSecondary" style={{ textAlign: 'center', maxWidth: 280 }}>
        {description}
      </AppText>
    </Screen>
  );
}
