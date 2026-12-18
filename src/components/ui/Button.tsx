import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing, TOUCH_TARGET } from '../../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  size?: 'md' | 'sm';
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  /** Shows a spinner and ignores taps. */
  loading?: boolean;
  disabled?: boolean;
}

export function Button({ label, onPress, variant = 'primary', icon, size = 'md', fullWidth, style, accessibilityHint, loading, disabled }: ButtonProps) {
  const { colors } = useTheme();

  const look = {
    primary: { bg: colors.primary, fg: colors.textOnPrimary, border: colors.primary },
    secondary: { bg: colors.surface, fg: colors.textPrimary, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  }[variant];

  return (
    <PressableScale
      onPress={loading || disabled ? undefined : onPress}
      disabled={loading || disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(loading || disabled), busy: !!loading }}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      style={[
        {
          minHeight: size === 'md' ? 48 : TOUCH_TARGET,
          paddingHorizontal: size === 'md' ? spacing.lg : spacing.md,
          borderRadius: radius.md,
          backgroundColor: look.bg,
          borderWidth: 1,
          borderColor: look.border,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: fullWidth ? 'stretch' : 'auto',
          opacity: disabled && !loading ? 0.5 : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        {loading ? <ActivityIndicator size="small" color={look.fg} /> : icon ? <Ionicons name={icon} size={18} color={look.fg} /> : null}
        <AppText variant={size === 'md' ? 'bodyStrong' : 'label'} style={{ color: look.fg }}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}
