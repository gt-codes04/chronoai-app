import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import type { IconName } from '../ui/Button';

interface FieldRowProps {
  icon: IconName;
  label: string;
  /** Highlights the icon bubble in the brand colour. */
  accent?: boolean;
  /** Draws a divider under the row (all but the last row in a group). */
  divider?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  children?: React.ReactNode;
}

/** One row of a grouped settings card: icon, label, then a value or control. */
export function FieldRow({ icon, label, accent, divider, onPress, accessibilityLabel, children }: FieldRowProps) {
  const { colors } = useTheme();
  const content = (
    <>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: radius.sm,
          backgroundColor: accent ? colors.primarySoft : colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={16} color={accent ? colors.primary : colors.textSecondary} />
      </View>
      <AppText variant="bodyStrong" style={{ flex: 1, fontFamily: 'Inter_500Medium' }} numberOfLines={1}>
        {label}
      </AppText>
      {children}
    </>
  );
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: divider ? 1 : 0,
    borderBottomColor: colors.border,
  };
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} style={style}>
        {content}
      </Pressable>
    );
  }
  return <View style={style}>{content}</View>;
}

/** The small grey/purple "pill" buttons used for date and time values. */
export function ValuePill({ label, onPress, accent, accessibilityLabel }: { label: string; onPress: () => void; accent?: boolean; accessibilityLabel: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={{
        minHeight: 36,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.sm,
        justifyContent: 'center',
        backgroundColor: accent ? colors.primarySoft : colors.surfaceMuted,
      }}
    >
      <AppText variant="label" style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: accent ? colors.primary : colors.textPrimary }}>
        {label}
      </AppText>
    </Pressable>
  );
}
