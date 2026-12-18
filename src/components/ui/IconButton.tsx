import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { TOUCH_TARGET } from '../../theme/tokens';
import type { IconName } from './Button';
import { PressableScale } from './PressableScale';

interface IconButtonProps {
  icon: IconName;
  /** Required: icon-only buttons must be labelled for screen readers. */
  accessibilityLabel: string;
  onPress: () => void;
  variant?: 'surface' | 'primary' | 'plain';
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon, accessibilityLabel, onPress, variant = 'surface', size = TOUCH_TARGET, style }: IconButtonProps) {
  const { colors, shadows } = useTheme();
  const look = {
    surface: { bg: colors.surface, fg: colors.textPrimary, border: colors.border },
    primary: { bg: colors.primary, fg: colors.textOnPrimary, border: colors.primary },
    plain: { bg: 'transparent', fg: colors.textPrimary, border: 'transparent' },
  }[variant];

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={size < TOUCH_TARGET ? (TOUCH_TARGET - size) / 2 : 0}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: look.bg,
          borderWidth: variant === 'surface' ? 1 : 0,
          borderColor: look.border,
          alignItems: 'center',
          justifyContent: 'center',
        },
        variant === 'surface' ? shadows.card : null,
        style,
      ]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.45)} color={look.fg} />
    </PressableScale>
  );
}
