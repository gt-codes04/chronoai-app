import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius } from '../../theme/tokens';
import type { CalendarEvent } from '../../types/event';
import { addDays, dayKey, formatLongDate, formatTimeRange, hourLabel, hoursOfDay, isSameDay, shortWeekday, startOfWeek } from '../../utils/date';
import { layoutDayEvents } from '../../utils/schedule';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';

interface WeekGridProps {
  weekOf: Date;
  selected: Date;
  today: Date;
  now: Date;
  eventsByDay: Map<string, CalendarEvent[]>;
  onSelectDay: (day: Date) => void;
  onEventPress: (event: CalendarEvent) => void;
  startHour?: number;
  endHour?: number;
  hourHeight?: number;
}

const GUTTER = 38;

/** Seven-day time grid. Tap a day header to open that day; tap an event to see it. */
export function WeekGrid({ weekOf, selected, today, now, eventsByDay, onSelectDay, onEventPress, startHour = 7, endHour = 21, hourHeight = 46 }: WeekGridProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const monday = startOfWeek(weekOf);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const col = width > 0 ? (width - GUTTER) / 7 : 0;
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = (endHour - startHour) * hourHeight;
  const y = (d: Date) => (Math.min(Math.max(hoursOfDay(d), startHour), endHour) - startHour) * hourHeight;
  const todayIndex = days.findIndex((d) => isSameDay(d, today));
  const nowVisible = todayIndex >= 0 && hoursOfDay(now) >= startHour && hoursOfDay(now) <= endHour;

  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ width: GUTTER }} />
        {days.map((d) => {
          const isToday = isSameDay(d, today);
          const isSelected = isSameDay(d, selected);
          return (
            <Pressable
              key={dayKey(d)}
              onPress={() => onSelectDay(d)}
              accessibilityRole="button"
              accessibilityLabel={`${formatLongDate(d)}${isToday ? ', today' : ''}. Open day view`}
              style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 44, justifyContent: 'center' }}
            >
              <AppText variant="caption" color="textSecondary" style={{ fontSize: 11, fontFamily: fonts.semibold }}>
                {shortWeekday(d)}
              </AppText>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isToday ? colors.primary : isSelected ? colors.primarySoft : 'transparent',
                }}
              >
                <AppText variant="label" style={{ fontFamily: fonts.bold, color: isToday ? colors.textOnPrimary : isSelected ? colors.primary : colors.textPrimary }}>
                  {d.getDate()}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ height: height + 8 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {todayIndex >= 0 && col > 0 ? (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: GUTTER + todayIndex * col, width: col, backgroundColor: colors.primarySoft, opacity: 0.45 }} />
        ) : null}

        {hours.map((h) => (
          <View
            key={h}
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', left: 0, right: 0, top: (h - startHour) * hourHeight + 4, flexDirection: 'row' }}
          >
            <AppText variant="caption" color="textSecondary" style={{ width: GUTTER, paddingRight: 6, textAlign: 'right', fontSize: 10, marginTop: -6 }}>
              {hourLabel(h).replace(' ', '')}
            </AppText>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          </View>
        ))}

        {col > 0
          ? days.flatMap((d, dayIndex) =>
              layoutDayEvents(eventsByDay.get(dayKey(d)) ?? []).map(({ event, lane, lanes }) => {
                const laneWidth = col / lanes;
                const blockHeight = Math.max(18, y(event.end) - y(event.start) - 2);
                // Only as many 12px lines as fit, so no half-cut line shows.
                const lines = Math.max(1, Math.floor((blockHeight - 4) / 12));
                return (
                  <Pressable
                    key={event.id}
                    onPress={() => onEventPress(event)}
                    accessibilityRole="button"
                    accessibilityLabel={`${event.title}, ${shortWeekday(d)} ${formatTimeRange(event.start, event.end)}`}
                    style={{
                      position: 'absolute',
                      top: y(event.start) + 5,
                      height: blockHeight,
                      left: GUTTER + dayIndex * col + lane * laneWidth + 1.5,
                      width: laneWidth - 3,
                      borderRadius: radius.sm - 4,
                      backgroundColor: colors.categorySoft[event.category],
                      borderLeftWidth: 3,
                      borderLeftColor: colors.category[event.category],
                      paddingHorizontal: 3,
                      paddingVertical: 2,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Too narrow to read? Show just the colour; tapping still opens it. */}
                    {laneWidth >= 34 ? (
                      <AppText
                        variant="caption"
                        numberOfLines={lines}
                        ellipsizeMode="tail"
                        allowFontScaling={false}
                        style={{ fontSize: 10, lineHeight: 12, fontFamily: fonts.semibold }}
                      >
                        {event.title}
                      </AppText>
                    ) : null}
                  </Pressable>
                );
              }),
            )
          : null}

        {nowVisible && col > 0 ? (
          <View
            accessible
            accessibilityLabel="Current time"
            style={{ position: 'absolute', top: y(now) + 4 - 4, left: GUTTER + todayIndex * col - 4, width: col + 4, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warning }} />
            <View style={{ flex: 1, height: 2, backgroundColor: colors.warning }} />
          </View>
        ) : null}
      </View>
    </Card>
  );
}
