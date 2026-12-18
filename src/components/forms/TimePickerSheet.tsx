import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, spacing } from '../../theme/tokens';
import { formatDuration, formatTime, minutesBetween } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { BottomSheet } from './BottomSheet';

const ROW = 52;

interface TimePickerSheetProps {
  visible: boolean;
  title: string;
  /** The day the times belong to. */
  day: Date;
  value: Date;
  /** For the end time: only later times are offered, with the duration shown. */
  after?: Date;
  onChange: (time: Date) => void;
  onClose: () => void;
}

/** Scrollable list of times in 15-minute steps. */
export function TimePickerSheet({ visible, title, day, value, after, onChange, onClose }: TimePickerSheetProps) {
  const { colors } = useTheme();

  const slots = useMemo(() => {
    const list: Date[] = [];
    for (let m = 0; m < 24 * 60; m += 15) {
      const d = new Date(day);
      d.setHours(0, m, 0, 0);
      if (!after || d > after) list.push(d);
    }
    if (after) {
      // Allow ending at midnight.
      const midnight = new Date(day);
      midnight.setHours(24, 0, 0, 0);
      list.push(midnight);
    }
    return list;
  }, [day, after]);

  const selectedIndex = Math.max(0, slots.findIndex((s) => s.getTime() === value.getTime()));

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <FlatList
        data={slots}
        keyExtractor={(d) => String(d.getTime())}
        style={{ height: ROW * 6.5 }}
        initialScrollIndex={Math.max(0, selectedIndex - 2)}
        getItemLayout={(_, index) => ({ length: ROW, offset: ROW * index, index })}
        renderItem={({ item }) => {
          const selected = item.getTime() === value.getTime();
          return (
            <Pressable
              onPress={() => {
                onChange(item);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={{
                height: ROW,
                marginHorizontal: spacing.lg,
                paddingHorizontal: spacing.md,
                borderRadius: 14,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: selected ? colors.primarySoft : 'transparent',
              }}
            >
              <AppText variant="bodyStrong" style={{ flex: 1, color: selected ? colors.primary : colors.textPrimary, fontFamily: selected ? fonts.bold : fonts.medium }}>
                {formatTime(item)}
                {after ? <AppText variant="label" color="textSecondary">{`   ${formatDuration(minutesBetween(after, item))}`}</AppText> : null}
              </AppText>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 0 }} />}
      />
    </BottomSheet>
  );
}
