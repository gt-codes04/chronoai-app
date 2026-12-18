import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Optional coloured dot (used for categories). */
  dot?: string;
  /** "solid" fills with the primary colour; "soft" uses a tinted outline. */
  look?: 'solid' | 'soft';
}

/** A rounded, tappable choice, e.g. "Work" or "30 min". */
export function Chip({ label, selected, onPress, dot, look = 'soft' }: ChipProps) {
  const { colors } = useTheme();
  const solid = look === 'solid' && selected;
  const bg = solid ? colors.primary : selected ? colors.primarySoft : colors.surface;
  const fg = solid ? colors.textOnPrimary : selected ? colors.primary : colors.textPrimary;
  const border = solid ? colors.primary : selected ? colors.primary : colors.border;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      hitSlop={3}
      style={{
        minHeight: 38,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.pill,
        borderWidth: selected && !solid ? 1.5 : 1,
        borderColor: border,
        backgroundColor: bg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: solid ? colors.textOnPrimary : dot }} /> : null}
      <AppText variant="label" style={{ fontSize: 14, color: fg, fontFamily: selected ? fonts.bold : fonts.medium }}>
        {label}
      </AppText>
    </Pressable>
  );
}
