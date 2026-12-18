import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OptionSheet } from '../../src/components/forms/OptionSheet';
import { TAB_BAR_SPACE } from '../../src/components/navigation/constants';
import { AppText } from '../../src/components/ui/AppText';
import { Avatar } from '../../src/components/ui/Avatar';
import { Button } from '../../src/components/ui/Button';
import type { IconName } from '../../src/components/ui/Button';
import { notificationsLoadError, reminderStatus, sendDatedTest, sendTestNotification } from '../../src/lib/notifications';
import { useAuth } from '../../src/store/AuthProvider';
import { useEvents } from '../../src/store/EventsProvider';
import { seriesIdOf } from '../../src/store/repeat';
import { useSettings } from '../../src/store/SettingsProvider';
import { useTheme, type ThemeMode } from '../../src/theme/ThemeProvider';
import { fonts, radius, spacing } from '../../src/theme/tokens';
import { REMINDER_OPTIONS } from '../../src/types/event';
import { formatTime, relativeDayLabel } from '../../src/utils/date';

const REMINDER_CHOICES = [{ value: '0', label: 'No reminder' }, ...REMINDER_OPTIONS.map((o) => ({ value: String(o.minutes), label: o.long }))];

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export default function ProfileScreen() {
  const { colors, shadows, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { fullName, user, signOut } = useAuth();
  const { events } = useEvents();
  const { remindersEnabled, defaultReminder, speakPreviews, update } = useSettings();
  const [sheet, setSheet] = useState(false);
  const [showCheck, setShowCheck] = useState(false);
  const [check, setCheck] = useState<Awaited<ReturnType<typeof reminderStatus>> | null>(null);

  const eventCount = useMemo(() => new Set(events.map((e) => seriesIdOf(e.id))).size, [events]);

  const loadCheck = useCallback(() => {
    reminderStatus().then(setCheck);
  }, []);
  useFocusEffect(loadCheck);

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can log back in any time with your email and password.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => signOut() },
    ]);

  const card = { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg } as const;
  const label = (t: string) => (
    <AppText variant="overline" color="textSecondary" style={{ marginTop: spacing.xs }}>
      {t}
    </AppText>
  );
  const row = (icon: IconName, title: string, right: React.ReactNode, sub?: string, divider = true, onPress?: () => void) => {
    const body = (
      <>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={16} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={{ fontSize: 15, fontFamily: fonts.medium }}>{title}</AppText>
          {sub ? (
            <AppText variant="caption" color="textSecondary">
              {sub}
            </AppText>
          ) : null}
        </View>
        {right}
      </>
    );
    const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: spacing.sm, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: divider ? 1 : 0, borderBottomColor: colors.border };
    return onPress ? (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={style}>
        {body}
      </Pressable>
    ) : (
      <View style={style}>{body}</View>
    );
  };

  const themeOption = (value: ThemeMode, title: string, icon: IconName) => {
    const selected = mode === value;
    return (
      <Pressable
        key={value}
        onPress={() => setMode(value)}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={`${title} theme`}
        style={{
          flex: 1,
          height: 64,
          borderRadius: 14,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : value === 'dark' ? '#161B29' : value === 'light' ? '#F8F9FC' : colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <Ionicons name={icon} size={20} color={selected ? colors.primary : value === 'dark' ? '#F3F5FA' : value === 'light' ? '#172033' : colors.textPrimary} />
        <AppText style={{ fontSize: 13, fontFamily: selected ? fonts.bold : fonts.semibold, color: selected ? colors.primary : value === 'dark' ? '#F3F5FA' : value === 'light' ? '#172033' : colors.textPrimary }}>
          {title}
        </AppText>
      </Pressable>
    );
  };

  const runTest = async (dated: boolean) => {
    try {
      if (dated) {
        const at = await sendDatedTest(2);
        Alert.alert('Test set', `It should arrive at ${formatTime(at)}.`);
      } else {
        await sendTestNotification(10);
        Alert.alert('Test sent', 'A notification should appear in about 10 seconds.');
      }
    } catch (e) {
      Alert.alert("Couldn't send a test", (e as Error).message);
    } finally {
      loadCheck();
    }
  };

  const version = Constants.expoConfig?.version ?? '0.1.0';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg, paddingBottom: TAB_BAR_SPACE + insets.bottom + spacing.md, gap: spacing.sm }}>
      <AppText variant="display" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32 }}>
        Profile
      </AppText>

      {/* Account */}
      <View style={[card, { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }, shadows.card]}>
        <Avatar name={fullName || 'You'} size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={{ fontSize: 17, fontFamily: fonts.bold }} numberOfLines={1}>
            {fullName || 'You'}
          </AppText>
          <AppText color="textSecondary" style={{ fontSize: 13 }} numberOfLines={1}>
            {user?.email}
          </AppText>
          <AppText color="primary" style={{ fontSize: 12, fontFamily: fonts.semibold }}>
            {`${eventCount} event${eventCount === 1 ? '' : 's'} in your calendar`}
          </AppText>
        </View>
      </View>

      {/* Notifications */}
      {label('NOTIFICATIONS')}
      <View style={card}>
        {row(
          'notifications-outline',
          'Reminder notifications',
          <Switch
            value={remindersEnabled}
            onValueChange={(v) => update({ remindersEnabled: v })}
            accessibilityLabel="Reminder notifications"
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />,
          'Event reminders on this phone',
        )}
        {row(
          'alarm-outline',
          'Default reminder',
          <>
            <AppText color="textSecondary" style={{ fontSize: 14 }}>
              {REMINDER_CHOICES.find((c) => c.value === String(defaultReminder))?.label ?? `${defaultReminder} min`}
            </AppText>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </>,
          'Used for new events and AI drafts',
          true,
          () => setSheet(true),
        )}
        {row(
          'volume-high-outline',
          'Read previews aloud',
          <Switch
            value={speakPreviews}
            onValueChange={(v) => update({ speakPreviews: v })}
            accessibilityLabel="Read previews aloud"
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />,
          'ChronoAI says each new event out loud',
        )}
        {row(
          'pulse-outline',
          'Check notifications',
          <Ionicons name={showCheck ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} />,
          'Test that reminders reach this phone',
          false,
          () => setShowCheck((s) => !s),
        )}
        {showCheck ? (
          <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: spacing.xs }}>
            {notificationsLoadError ? (
              <AppText variant="caption" color="danger">{`Notifications couldn't load: ${notificationsLoadError}`}</AppText>
            ) : null}
            <AppText style={{ fontSize: 13 }}>
              {check == null
                ? 'Checking…'
                : `${check.permission === 'granted' ? '✅ Allowed' : check.permission === 'denied' ? '❌ Blocked in phone settings' : '⚠️ Not allowed yet'} · ${check.scheduled} scheduled${check.next ? ` · next ${relativeDayLabel(check.next)}, ${formatTime(check.next)}` : ''}`}
            </AppText>
            <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
              <Button label="Test now" size="sm" variant="secondary" icon="notifications-outline" onPress={() => runTest(false)} />
              <Button label="Test in 2 min" size="sm" variant="secondary" icon="timer-outline" onPress={() => runTest(true)} />
              {check?.permission === 'denied' ? <Button label="Phone settings" size="sm" variant="secondary" onPress={() => Linking.openSettings()} /> : null}
            </View>
          </View>
        ) : null}
      </View>

      {/* Appearance & region */}
      {label('APPEARANCE & REGION')}
      <View style={[card, { padding: 14, gap: 12 }]}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Theme" style={{ flexDirection: 'row', gap: spacing.xs }}>
          {themeOption('light', 'Light', 'sunny-outline')}
          {themeOption('dark', 'Dark', 'moon-outline')}
          {themeOption('system', 'System', 'phone-portrait-outline')}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
          <Ionicons name="globe-outline" size={18} color={colors.primary} />
          <AppText style={{ flex: 1, fontSize: 15, fontFamily: fonts.medium }}>Time zone</AppText>
          <AppText color="textSecondary" style={{ fontSize: 14 }}>
            {deviceTimeZone().replace(/_/g, ' ')}
          </AppText>
        </View>
        <AppText variant="caption" color="textSecondary">
          Follows your phone's time zone automatically.
        </AppText>
      </View>

      {/* Log out */}
      <Pressable
        onPress={confirmLogout}
        accessibilityRole="button"
        style={{ minHeight: 48, borderRadius: radius.md + 2, borderWidth: 1.5, borderColor: colors.danger, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: spacing.xs }}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <AppText color="danger" style={{ fontSize: 15, fontFamily: fonts.bold }}>
          Log out
        </AppText>
      </Pressable>

      <AppText variant="caption" color="textSecondary" style={{ textAlign: 'center', marginTop: spacing.xs }}>
        {`ChronoAI v${version} · Your data stays private to your account`}
      </AppText>

      <OptionSheet
        visible={sheet}
        title="Default reminder"
        options={REMINDER_CHOICES}
        value={String(defaultReminder)}
        onChange={(v) => update({ defaultReminder: Number(v) })}
        onClose={() => setSheet(false)}
      />
    </ScrollView>
  );
}
