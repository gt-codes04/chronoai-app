import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing, TOUCH_TARGET } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';

interface CalendarHeaderProps {
  title: string;
  titleMuted?: string;
  subtitle?: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  prevLabel: string;
  nextLabel: string;
  showToday: boolean;
}

/** "December 2026" title with Today, previous and next controls. */
export function CalendarHeader({ title, titleMuted, subtitle, onPrev, onNext, onToday, prevLabel, nextLabel, showToday }: CalendarHeaderProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View style={{ flex: 1 }}>
        <AppText variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ fontSize: 26, lineHeight: 32 }}>
          {title}
          {titleMuted ? <AppText variant="display" color="textSecondary" style={{ fontSize: 26, lineHeight: 32, fontFamily: fonts.semibold }}>{` ${titleMuted}`}</AppText> : null}
        </AppText>
        {subtitle ? (
          <AppText variant="label" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {showToday ? (
        <Pressable
          onPress={onToday}
          accessibilityRole="button"
          accessibilityLabel="Go to today"
          style={{ minHeight: TOUCH_TARGET, justifyContent: 'center' }}
        >
          <View style={{ paddingHorizontal: spacing.sm, height: 34, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center' }}>
            <AppText variant="label" color="primary" style={{ fontFamily: fonts.semibold }}>
              Today
            </AppText>
          </View>
        </Pressable>
      ) : null}
      <IconButton icon="chevron-back" accessibilityLabel={prevLabel} onPress={onPrev} />
      <IconButton icon="chevron-forward" accessibilityLabel={nextLabel} onPress={onNext} />
    </View>
  );
}
