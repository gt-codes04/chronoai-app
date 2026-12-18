import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../src/components/ui/AppText';
import { Button } from '../src/components/ui/Button';
import { useAuth } from '../src/store/AuthProvider';
import { markOnboarded } from '../src/store/onboarding';
import { useTheme } from '../src/theme/ThemeProvider';
import { fonts, radius, spacing } from '../src/theme/tokens';

const SLIDES = [
  { key: 'say', title: 'Plan your day by simply saying it', text: 'Type "Lunch with Sara tomorrow at 1" and ChronoAI turns it into an event. You check it before it saves.' },
  { key: 'clash', title: 'Never double-book again', text: 'ChronoAI spots clashes and duplicates, and suggests free times that fit.' },
  { key: 'remind', title: 'Reminders that keep you on time', text: 'Get a nudge before every event, plus a short AI plan of your day each morning.' },
] as const;

function Illustration({ kind }: { kind: (typeof SLIDES)[number]['key'] }) {
  const { colors, shadows } = useTheme();
  const bubble = (text: string) => (
    <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.primary, borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 10 }}>
      <AppText style={{ color: '#FFFFFF', fontSize: 15, fontFamily: fonts.medium }}>{text}</AppText>
    </View>
  );
  const card = (tag: string, tagColor: string, title: string, sub: string, icon: React.ComponentProps<typeof Ionicons>['name']) => (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 }, shadows.card]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={icon} size={14} color={tagColor} />
        <AppText style={{ fontSize: 11, letterSpacing: 0.8, fontFamily: fonts.bold, color: tagColor }}>{tag}</AppText>
      </View>
      <AppText style={{ fontSize: 17, fontFamily: fonts.bold }}>{title}</AppText>
      <AppText color="textSecondary" style={{ fontSize: 13 }}>
        {sub}
      </AppText>
    </View>
  );
  return (
    <View style={{ width: '100%', maxWidth: 340, gap: 12, padding: 18, borderRadius: 28, backgroundColor: colors.primarySoft }}>
      {kind === 'say' ? (
        <>
          {bubble('Lunch with Sara tomorrow at 1')}
          {card('EVENT READY', colors.success, 'Lunch with Sara', 'Tomorrow · 1:00 – 2:00 PM · Social', 'sparkles')}
        </>
      ) : kind === 'clash' ? (
        <>
          {card('CLASH FOUND', colors.warning, 'Team sync at 3:00 PM', 'Overlaps with "Design review"', 'alert-circle')}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['2:00 PM', '4:30 PM'].map((t) => (
              <View key={t} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }}>
                <AppText color="primary" style={{ fontSize: 13, fontFamily: fonts.semibold }}>{`Try ${t}`}</AppText>
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          {card('REMINDER · IN 30 MIN', colors.primary, 'Dentist appointment', '10:30 AM · City Dental', 'notifications')}
          {card('YOUR DAY', colors.secondary, '3 events, 2 free hours', 'Best focus time: 1:00 – 3:00 PM', 'sunny')}
        </>
      )}
    </View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const scroller = useRef<ScrollView>(null);

  if (session) return <Redirect href="/" />;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  const go = (to: '/register' | '/login') => {
    markOnboarded();
    router.replace(to);
  };
  const next = () => {
    if (page < SLIDES.length - 1) scroller.current?.scrollTo({ x: (page + 1) * width, animated: true });
    else go('/register');
  };
  const last = page === SLIDES.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="sparkles" size={17} color="#FFFFFF" />
          </View>
          <AppText style={{ fontSize: 20, fontFamily: fonts.bold }}>
            Chrono<AppText style={{ fontSize: 20, fontFamily: fonts.bold, color: colors.primary }}>AI</AppText>
          </AppText>
        </View>
        {!last ? (
          <Pressable onPress={() => go('/login')} accessibilityRole="button" hitSlop={10}>
            <AppText color="textSecondary" style={{ fontSize: 15, fontFamily: fonts.semibold }}>
              Skip
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} style={{ flex: 1 }}>
        {SLIDES.map((s) => (
          <View key={s.key} style={{ width, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
            <Illustration kind={s.key} />
            <View style={{ gap: spacing.xs, maxWidth: 360 }}>
              <AppText variant="display" accessibilityRole="header" style={{ fontSize: 28, lineHeight: 34, textAlign: 'center' }}>
                {s.title}
              </AppText>
              <AppText color="textSecondary" style={{ fontSize: 15, lineHeight: 22, textAlign: 'center' }}>
                {s.text}
              </AppText>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} accessibilityLabel={`Page ${page + 1} of ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <View key={s.key} style={{ width: i === page ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === page ? colors.primary : colors.border }} />
          ))}
        </View>
        <Button label={last ? 'Get started' : 'Next'} onPress={next} fullWidth style={{ minHeight: 56, borderRadius: radius.md + 2 }} />
        <Pressable onPress={() => go('/login')} accessibilityRole="button" style={{ alignSelf: 'center', padding: 6 }}>
          <AppText color="textSecondary" style={{ fontSize: 14 }}>
            Already have an account? <AppText color="primary" style={{ fontSize: 14, fontFamily: fonts.bold }}>Log in</AppText>
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}
