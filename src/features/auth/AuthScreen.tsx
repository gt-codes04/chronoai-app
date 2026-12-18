import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, spacing } from '../../theme/tokens';

interface AuthScreenProps {
  title: string;
  subtitle: string;
  onBack?: () => void;
  showLogo?: boolean;
  /** Decorative circle position. */
  blob?: 'left' | 'right';
  children: React.ReactNode;
  footer: React.ReactNode;
}

/** Shared frame for the Log in and Create account screens. */
export function AuthScreen({ title, subtitle, onBack, showLogo, blob = 'right', children, footer }: AuthScreenProps) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -140,
          ...(blob === 'right' ? { right: -100 } : { left: -100 }),
          width: 320,
          height: 320,
          borderRadius: 160,
          backgroundColor: colors.primarySoft,
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg, paddingHorizontal: spacing.lg }}
      >
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </Pressable>
        ) : null}

        <View style={{ gap: spacing.xs, marginTop: spacing.lg }}>
          {showLogo ? (
            <View
              style={[
                { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
                shadows.glow,
              ]}
            >
              <Ionicons name="time-outline" size={28} color="#FFFFFF" />
            </View>
          ) : null}
          <AppText variant="display" accessibilityRole="header" style={{ fontSize: 30, lineHeight: 36 }}>
            {title}
          </AppText>
          <AppText color="textSecondary" style={{ fontSize: 15, lineHeight: 22 }}>
            {subtitle}
          </AppText>
        </View>

        <View style={{ gap: 14, marginTop: spacing.lg }}>{children}</View>

        <View style={{ flex: 1, minHeight: spacing.lg }} />
        <View style={{ gap: 14, marginTop: spacing.lg }}>{footer}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** "New to ChronoAI? Create an account" style line. */
export function SwitchLine({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
      <AppText color="textSecondary" style={{ fontSize: 15 }}>
        {text}
      </AppText>
      <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8}>
        <AppText color="primary" style={{ fontSize: 15, fontFamily: fonts.bold }}>
          {action}
        </AppText>
      </Pressable>
    </View>
  );
}

/** A red or neutral message box above the button. */
export function FormMessage({ tone, text }: { tone: 'error' | 'info'; text: string }) {
  const { colors } = useTheme();
  const isError = tone === 'error';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        gap: spacing.xs,
        alignItems: 'flex-start',
        padding: spacing.sm,
        borderRadius: 14,
        backgroundColor: isError ? colors.dangerSoft : colors.primarySoft,
      }}
    >
      <Ionicons name={isError ? 'alert-circle' : 'mail-outline'} size={18} color={isError ? colors.danger : colors.primary} style={{ marginTop: 1 }} />
      <AppText style={{ flex: 1, fontSize: 14, lineHeight: 20, color: isError ? colors.danger : colors.textPrimary }}>{text}</AppText>
    </View>
  );
}
