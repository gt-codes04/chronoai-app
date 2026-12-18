import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { addMonths, dayKey, formatLongDate, isSameDay, isSameMonth, monthGrid, monthYear, startOfDay } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';
import { BottomSheet } from './BottomSheet';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface DatePickerSheetProps {
  visible: boolean;
  value: Date;
  onChange: (day: Date) => void;
  onClose: () => void;
}

/** Month calendar in a bottom sheet: tap a day to pick it. */
export function DatePickerSheet({ visible, value, onChange, onClose }: DatePickerSheetProps) {
  const { colors } = useTheme();
  const [month, setMonth] = useState(value);
  useEffect(() => {
    if (visible) setMonth(value);
  }, [visible, value]);
  const today = startOfDay(new Date());
  const { month: name, year } = monthYear(month);

  return (
    <BottomSheet visible={visible} title="Pick a date" onClose={onClose}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppText variant="title" style={{ flex: 1 }}>
            {name} <AppText variant="title" color="textSecondary">{year}</AppText>
          </AppText>
          <IconButton icon="chevron-back" accessibilityLabel="Previous month" onPress={() => setMonth((m) => addMonths(m, -1))} />
          <View style={{ width: spacing.xs }} />
          <IconButton icon="chevron-forward" accessibilityLabel="Next month" onPress={() => setMonth((m) => addMonths(m, 1))} />
        </View>
        <View style={{ flexDirection: 'row' }} importantForAccessibility="no-hide-descendants">
          {WEEKDAYS.map((d, i) => (
            <AppText key={i} variant="caption" color="textSecondary" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semibold }}>
              {d}
            </AppText>
          ))}
        </View>
        {monthGrid(month).map((week) => (
          <View key={dayKey(week[0])} style={{ flexDirection: 'row' }}>
            {week.map((day) => {
              const selected = isSameDay(day, value);
              const isToday = isSameDay(day, today);
              const inMonth = isSameMonth(day, month);
              return (
                <Pressable
                  key={dayKey(day)}
                  onPress={() => {
                    onChange(day);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${formatLongDate(day)}${isToday ? ', today' : ''}`}
                  style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radius.pill,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected ? colors.primary : 'transparent',
                      borderWidth: isToday && !selected ? 1.5 : 0,
                      borderColor: colors.primary,
                    }}
                  >
                    <AppText
                      variant="label"
                      style={{
                        fontSize: 15,
                        fontFamily: selected || isToday ? fonts.bold : fonts.medium,
                        color: selected ? colors.textOnPrimary : isToday ? colors.primary : inMonth ? colors.textPrimary : colors.textSecondary,
                        opacity: inMonth ? 1 : 0.5,
                      }}
                    >
                      {day.getDate()}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}
