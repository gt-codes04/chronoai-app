import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  /** Adds a show/hide eye button. */
  password?: boolean;
  children?: React.ReactNode;
}

/** A labelled input with a purple focus ring, as in the design. */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField({ label, error, password, children, onFocus, onBlur, ...rest }, ref) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" style={{ fontFamily: fonts.semibold, fontSize: 13 }}>
        {label}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          borderWidth: focused || error ? 1.5 : 1,
          borderColor,
          borderRadius: 14,
          backgroundColor: colors.surface,
          paddingLeft: 14,
          paddingRight: password ? 6 : 14,
        }}
      >
        <TextInput
          ref={ref}
          {...rest}
          accessibilityLabel={label}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={password ? hidden : rest.secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={{ flex: 1, height: 50, fontFamily: fonts.medium, fontSize: 15, color: colors.textPrimary }}
        />
        {password ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {children}
      {error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite" style={{ marginTop: spacing.xxs / 2 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
});
