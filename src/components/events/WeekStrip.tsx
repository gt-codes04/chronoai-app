import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { addDays, formatLongDate, isSameDay, shortWeekday, startOfWeek } from '../../utils/date';
import { AppText } from '../ui/AppText';

interface WeekStripProps {
  selected: Date;
  today: Date;
  /** Which week to show (defaults to the week containing today). */
  weekOf?: Date;
  onSelect: (day: Date) => void;
  /** Returns true when a day has at least one event (shows a dot). */
  hasEvents: (day: Date) => boolean;
}

/** Mon–Sun day picker: the selected day is filled, today is outlined, dots mark busy days. */
export function WeekStrip({ selected, today, weekOf, onSelect, hasEvents }: WeekStripProps) {
  const { colors } = useTheme();
  const monday = startOfWeek(weekOf ?? today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityRole="tablist">
      {days.map((day) => {
        const isSelected = isSameDay(day, selected);
        const isToday = isSameDay(day, today);
        const busy = hasEvents(day);
        return (
          <Pressable
            key={day.toDateString()}
            onPress={() => onSelect(day)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${formatLongDate(day)}${isToday ? ', today' : ''}${busy ? ', has events' : ''}`}
            style={{
              width: 44,
              paddingVertical: spacing.xs + 2,
              borderRadius: radius.md,
              alignItems: 'center',
              gap: 4,
              backgroundColor: isSelected ? colors.primary : 'transparent',
              borderWidth: isToday && !isSelected ? 1.5 : 0,
              borderColor: colors.primary,
            }}
          >
            <AppText variant="caption" style={{ color: isSelected ? colors.textOnPrimary : colors.textSecondary, fontFamily: fonts.medium }}>
              {shortWeekday(day)}
            </AppText>
            <AppText
              variant="heading"
              style={{ color: isSelected ? colors.textOnPrimary : isToday ? colors.primary : colors.textPrimary, fontFamily: fonts.semibold }}
            >
              {day.getDate()}
            </AppText>
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: busy ? (isSelected ? colors.textOnPrimary : colors.primary) : 'transparent',
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
