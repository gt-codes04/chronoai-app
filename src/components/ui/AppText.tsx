import React from 'react';
import { Text, type TextProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { typography, type ThemeColors, type TypographyVariant } from '../../theme/tokens';

type TextColor = 'textPrimary' | 'textSecondary' | 'textOnPrimary' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: TextColor;
}

/** All text in the app goes through this, so type stays consistent. */
export function AppText({ variant = 'body', color = 'textPrimary', style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      style={[typography[variant], { color: (colors as ThemeColors)[color] as string }, style]}
      {...rest}
    />
  );
}
