import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useRouter, type Href } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import type { IconName } from '../ui/Button';
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from './constants';

export { TAB_BAR_SPACE } from './constants';

const TABS: Record<string, { label: string; active: IconName; inactive: IconName }> = {
  index: { label: 'Home', active: 'home', inactive: 'home-outline' },
  calendar: { label: 'Calendar', active: 'calendar', inactive: 'calendar-outline' },
  assistant: { label: 'AI Assistant', active: 'sparkles', inactive: 'sparkles' },
  reminders: { label: 'Reminders', active: 'notifications', inactive: 'notifications-outline' },
  profile: { label: 'Profile', active: 'person-circle', inactive: 'person-circle-outline' },
};

/**
 * Floating bottom navigation: an active-tab pill, filled icons for the
 * active tab, and a raised AI button in the centre as the signature action.
 */
// Where each tab lives in Expo Router.
const HREF: Record<string, Href> = {
  index: '/',
  calendar: '/calendar',
  assistant: '/assistant',
  reminders: '/reminders',
  profile: '/profile',
};

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Hide while the keyboard is open (e.g. typing in the AI chat).
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (keyboardOpen) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + TAB_BAR_MARGIN }]}>
      <View style={[styles.bar, { backgroundColor: colors.tabBar, borderColor: colors.border }, shadows.floating]}>
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          const options = descriptors?.[route.key]?.options ?? {};
          const isAI = route.name === 'assistant';

          const onPress = () => {
            if (focused) return;
            // Some Expo Router versions don't pass `navigation` to custom tab bars,
            // so it is optional here and Expo Router's own router does the navigating.
            const event = navigation?.emit?.({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (event?.defaultPrevented) return;
            const href = HREF[route.name];
            if (href) router.navigate(href);
            else navigation?.navigate?.(route.name, route.params);
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? tab.label}
              style={styles.item}
            >
              {isAI ? (
                <View
                  style={[
                    styles.aiButton,
                    { backgroundColor: colors.primary, borderColor: focused ? colors.primarySoft : colors.tabBar },
                    shadows.glow,
                  ]}
                >
                  <Ionicons name="sparkles" size={24} color={colors.textOnPrimary} />
                </View>
              ) : (
                <>
                  <View style={[styles.pill, focused && { backgroundColor: colors.primarySoft }]}>
                    <Ionicons name={focused ? tab.active : tab.inactive} size={22} color={focused ? colors.primary : colors.textSecondary} />
                  </View>
                  <AppText
                    variant="caption"
                    numberOfLines={1}
                    style={{ fontSize: 11, color: focused ? colors.primary : colors.textSecondary, fontFamily: focused ? fonts.semibold : fonts.medium }}
                  >
                    {tab.label}
                  </AppText>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
  },
  bar: {
    height: TAB_BAR_HEIGHT,
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    height: TAB_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pill: {
    width: 52,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiButton: {
    width: 56,
    height: 56,
    marginTop: -26,
    borderRadius: 28,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
