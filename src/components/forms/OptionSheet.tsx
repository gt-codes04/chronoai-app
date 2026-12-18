import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { BottomSheet } from './BottomSheet';

interface OptionSheetProps<T extends string> {
  visible: boolean;
  title: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  onClose: () => void;
}

/** A short list of choices with a tick on the chosen one. */
export function OptionSheet<T extends string>({ visible, title, options, value, onChange, onClose }: OptionSheetProps<T>) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xxs }}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => {
                onChange(o.value);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={{
                minHeight: 52,
                paddingHorizontal: spacing.md,
                borderRadius: 14,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: selected ? colors.primarySoft : 'transparent',
              }}
            >
              <AppText variant="bodyStrong" style={{ flex: 1, color: selected ? colors.primary : colors.textPrimary, fontFamily: selected ? fonts.bold : fonts.medium }}>
                {o.label}
              </AppText>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
