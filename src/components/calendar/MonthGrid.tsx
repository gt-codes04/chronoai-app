import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import type { CalendarEvent, EventCategory } from '../../types/event';
import { dayKey, formatLongDate, isSameDay, isSameMonth, monthGrid } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

interface MonthGridProps {
  month: Date;
  selected: Date;
  today: Date;
  eventsByDay: Map<string, CalendarEvent[]>;
  onSelect: (day: Date) => void;
}

/** Month view: whole weeks, today and selection highlighted, category dots per day. */
export const MonthGrid = memo(function MonthGrid({ month, selected, today, eventsByDay, onSelect }: MonthGridProps) {
  const { colors } = useTheme();
  const weeks = monthGrid(month);

  return (
    <Card style={{ paddingHorizontal: spacing.xs, paddingVertical: spacing.sm }}>
      <View style={{ flexDirection: 'row', marginBottom: spacing.xxs }} importantForAccessibility="no-hide-descendants">
        {WEEKDAYS.map((d) => (
          <AppText key={d} variant="caption" color="textSecondary" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 11 }}>
            {d}
          </AppText>
        ))}
      </View>

      {weeks.map((week) => (
        <View key={dayKey(week[0])} style={{ flexDirection: 'row' }}>
          {week.map((day) => {
            const inMonth = isSameMonth(day, month);
            const isToday = isSameDay(day, today);
            const isSelected = isSameDay(day, selected);
            const events = eventsByDay.get(dayKey(day)) ?? [];
            // Up to 3 dots, one per distinct category.
            const cats = Array.from(new Set(events.map((e) => e.category))).slice(0, 3) as EventCategory[];

            const circleBg = isSelected ? colors.primary : isToday ? colors.primarySoft : 'transparent';
            const numColor = isSelected ? colors.textOnPrimary : isToday ? colors.primary : inMonth ? colors.textPrimary : colors.textSecondary;

            return (
              <Pressable
                key={dayKey(day)}
                onPress={() => onSelect(day)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${formatLongDate(day)}${isToday ? ', today' : ''}, ${events.length ? `${events.length} event${events.length === 1 ? '' : 's'}` : 'no events'}`}
                style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', gap: 3 }}
              >
                <View style={{ width: 32, height: 32, borderRadius: radius.pill, backgroundColor: circleBg, alignItems: 'center', justifyContent: 'center', opacity: inMonth ? 1 : 0.5 }}>
                  <AppText variant="label" style={{ color: numColor, fontFamily: isSelected || isToday ? fonts.bold : fonts.medium, fontSize: 14 }}>
                    {day.getDate()}
                  </AppText>
                </View>
                <View style={{ flexDirection: 'row', gap: 2, height: 5 }}>
                  {cats.map((c) => (
                    <View key={c} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.category[c], opacity: inMonth ? 1 : 0.5 }} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
});
