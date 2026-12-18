import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import type { CalendarEvent } from '../../types/event';
import { formatTimeRange, hourLabel, hoursOfDay, isSameDay, minutesBetween } from '../../utils/date';
import { layoutDayEvents } from '../../utils/schedule';
import { AppText } from '../ui/AppText';

interface DayTimelineProps {
  date: Date;
  events: CalendarEvent[];
  now: Date;
  onEventPress: (event: CalendarEvent) => void;
  startHour?: number;
  endHour?: number;
  hourHeight?: number;
}

const GUTTER = 52;

/** Vertical hour grid with events placed by time; overlapping events sit side by side. */
export function DayTimeline({ date, events, now, onEventPress, startHour = 7, endHour = 22, hourHeight = 56 }: DayTimelineProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const height = (endHour - startHour) * hourHeight;
  const columnWidth = Math.max(0, width - GUTTER);
  const y = (d: Date) => (Math.min(Math.max(hoursOfDay(d), startHour), endHour) - startHour) * hourHeight;
  const showNow = isSameDay(date, now) && hoursOfDay(now) >= startHour && hoursOfDay(now) <= endHour;

  return (
    <View style={{ height: height + 12, marginTop: 6 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {hours.map((h) => (
        <View
          key={h}
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', left: 0, right: 0, top: (h - startHour) * hourHeight, flexDirection: 'row', alignItems: 'flex-start' }}
        >
          <AppText variant="caption" color="textSecondary" style={{ width: GUTTER - 8, fontSize: 11, marginTop: -8 }}>
            {hourLabel(h)}
          </AppText>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        </View>
      ))}

      {width > 0
        ? layoutDayEvents(events).map(({ event, lane, lanes }) => {
            const top = y(event.start) + 1;
            const blockHeight = Math.max(22, y(event.end) - y(event.start) - 3);
            const laneWidth = columnWidth / lanes;
            const compact = blockHeight < 40;
            return (
              <Pressable
                key={event.id}
                onPress={() => onEventPress(event)}
                accessibilityRole="button"
                accessibilityLabel={`${event.title}, ${formatTimeRange(event.start, event.end)}${event.location ? `, ${event.location}` : ''}`}
                style={{
                  position: 'absolute',
                  top,
                  height: blockHeight,
                  left: GUTTER + lane * laneWidth,
                  width: laneWidth - 4,
                  borderRadius: radius.sm,
                  backgroundColor: colors.categorySoft[event.category],
                  borderLeftWidth: 4,
                  borderLeftColor: colors.category[event.category],
                  paddingHorizontal: spacing.xs,
                  paddingVertical: compact ? 2 : 6,
                  justifyContent: compact ? 'center' : 'flex-start',
                  overflow: 'hidden',
                }}
              >
                <AppText variant="label" numberOfLines={compact ? 1 : 2} style={{ fontFamily: fonts.semibold }}>
                  {event.title}
                  {compact ? <AppText variant="caption" color="textSecondary">{`  ${formatTimeRange(event.start, event.end)}`}</AppText> : null}
                </AppText>
                {!compact ? (
                  <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                    {formatTimeRange(event.start, event.end)}
                    {event.location && minutesBetween(event.start, event.end) >= 60 ? ` · ${event.location}` : ''}
                  </AppText>
                ) : null}
              </Pressable>
            );
          })
        : null}

      {showNow ? (
        <View
          accessible
          accessibilityLabel="Current time"
          style={{ position: 'absolute', left: GUTTER - 6, right: 0, top: y(now) - 5, flexDirection: 'row', alignItems: 'center' }}
        >
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.warning }} />
          <View style={{ flex: 1, height: 2, backgroundColor: colors.warning }} />
        </View>
      ) : null}
    </View>
  );
}
