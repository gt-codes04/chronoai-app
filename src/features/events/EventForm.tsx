import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip } from '../../components/forms/Chip';
import { DatePickerSheet } from '../../components/forms/DatePickerSheet';
import { FieldRow, ValuePill } from '../../components/forms/FieldRow';
import { OptionSheet } from '../../components/forms/OptionSheet';
import { TimePickerSheet } from '../../components/forms/TimePickerSheet';
import { hasClockPicker, openClockPicker } from '../../components/forms/clockPicker';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { repeatLabel, REPEAT_OPTIONS } from '../../store/repeat';
import { useEvents, type EventInput } from '../../store/EventsProvider';
import { useSettings } from '../../store/SettingsProvider';
import { findConflicts, suggestFreeSlots } from '../../utils/conflicts';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { CATEGORIES, CATEGORY_LABEL, REMINDER_OPTIONS, type CalendarEvent, type EventCategory, type RepeatRule } from '../../types/event';
import { formatTime, formatTimeRange, relativeDayLabel, startOfDay } from '../../utils/date';

interface EventFormProps {
  /** Pre-fill for editing; leave empty for a new event. */
  initial?: CalendarEvent;
  /** Values to start a NEW event with (e.g. an AI draft opened with Edit). */
  prefill?: Partial<CalendarEvent>;
  /** The day to start on for a new event. */
  initialDay?: Date;
  onCancel: () => void;
  onSave: (input: EventInput) => void;
  /** True while the event is being saved to the server. */
  saving?: boolean;
}

/** Sensible start for a new event: the next whole hour today, else 9:00 AM. */
function defaultStart(day: Date): Date {
  const now = new Date();
  const start = startOfDay(day);
  if (startOfDay(now).getTime() === start.getTime() && now.getHours() < 23) {
    start.setHours(now.getHours() + 1, 0, 0, 0);
  } else {
    start.setHours(9, 0, 0, 0);
  }
  return start;
}

/** Moves a time onto a different day, keeping the clock time. */
function onDay(day: Date, time: Date): Date {
  const d = startOfDay(day);
  d.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return d;
}

export function EventForm({ initial, prefill, initialDay, onCancel, onSave, saving }: EventFormProps) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const editing = !!initial;
  const seed = initial ?? prefill;

  const firstStart = seed?.start ?? defaultStart(initialDay ?? new Date());
  const [title, setTitle] = useState(seed?.title ?? '');
  const [description, setDescription] = useState(seed?.description ?? '');
  const [location, setLocation] = useState(seed?.location ?? '');
  const [day, setDay] = useState(startOfDay(firstStart));
  const [start, setStart] = useState(firstStart);
  const [end, setEnd] = useState(seed?.end ?? new Date(firstStart.getTime() + 60 * 60000));
  const [allDay, setAllDay] = useState(seed?.allDay ?? false);
  const [repeat, setRepeat] = useState<RepeatRule>(seed?.repeat ?? 'none');
  const [category, setCategory] = useState<EventCategory>(seed?.category ?? 'work');
  const { defaultReminder } = useSettings();
  const [reminders, setReminders] = useState<number[]>(seed?.reminderMinutes ?? (defaultReminder ? [defaultReminder] : []));
  const [sheet, setSheet] = useState<null | 'date' | 'start' | 'end' | 'repeat'>(null);
  const [tried, setTried] = useState(false);
  const titleRef = useRef<TextInput>(null);

  const titleError = tried && !title.trim() ? 'Give your event a name' : null;

  // Clash check against your other events (an event never clashes with itself).
  const { events } = useEvents();
  const clashes = useMemo(() => (allDay ? [] : findConflicts(events, start, end, initial?.id)), [events, start, end, allDay, initial?.id]);
  const freeTimes = useMemo(() => (clashes.length ? suggestFreeSlots(events, start, end, 2, initial?.id) : []), [clashes, events, start, end, initial?.id]);
  const moveTo = (s: Date, e: Date) => {
    setDay(startOfDay(s));
    setStart(s);
    setEnd(e);
  };

  const repeatOptions = useMemo(() => REPEAT_OPTIONS.map((r) => ({ value: r, label: repeatLabel(r, start) })), [start]);

  const pickDay = (d: Date) => {
    const duration = end.getTime() - start.getTime();
    const newStart = onDay(d, start);
    setDay(startOfDay(d));
    setStart(newStart);
    setEnd(new Date(newStart.getTime() + duration));
  };

  const pickStart = (t: Date) => {
    // Keep the same length when the start moves.
    const duration = end.getTime() - start.getTime();
    setStart(t);
    setEnd(new Date(t.getTime() + duration));
  };

  // End time from the clock dial: must be after the start. 12:00 AM means midnight at the end of the day.
  const pickEnd = (t: Date) => {
    let next = t;
    if (next <= start && next.getHours() === 0 && next.getMinutes() === 0) next = new Date(next.getTime() + 86400000);
    if (next <= start) {
      Alert.alert('Check the end time', `The event has to end after it starts (${formatTime(start)}).`);
      return;
    }
    setEnd(next);
  };

  // Android: the phone's clock dial. Other phones: the scrolling list.
  const chooseTime = (which: 'start' | 'end') => {
    if (hasClockPicker) {
      if (which === 'start') openClockPicker(day, start, pickStart);
      else openClockPicker(day, end, pickEnd);
    } else setSheet(which);
  };

  const toggleReminder = (m: number) =>
    setReminders((list) => (list.includes(m) ? list.filter((x) => x !== m) : [...list, m].sort((a, b) => a - b)));

  const save = () => {
    if (saving) return;
    setTried(true);
    if (!title.trim()) {
      titleRef.current?.focus();
      return;
    }
    const dayStart = startOfDay(day);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 0, 0);
    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      location: location.trim() || undefined,
      start: allDay ? dayStart : start,
      end: allDay ? dayEnd : end,
      allDay: allDay || undefined,
      repeat: repeat === 'none' ? undefined : repeat,
      recurring: repeat === 'none' ? undefined : repeatLabel(repeat, start),
      category,
      reminderMinutes: reminders,
      attendees: seed?.attendees,
      createdByAI: seed?.createdByAI,
    });
  };

  const inputText = { fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header: Cancel · New event · Save */}
      <View style={{ paddingTop: insets.top + spacing.xs }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xs, paddingTop: spacing.xxs }}>
          <Pressable onPress={onCancel} accessibilityRole="button" style={{ minWidth: 72, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="bodyStrong" color="textSecondary" style={{ fontFamily: fonts.medium }}>
              Cancel
            </AppText>
          </Pressable>
          <AppText variant="heading" accessibilityRole="header" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.bold }}>
            {editing ? 'Edit event' : 'New event'}
          </AppText>
          <Pressable onPress={save} accessibilityRole="button" style={{ minWidth: 72, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="bodyStrong" color="primary" style={{ fontFamily: fonts.bold }}>
              Save
            </AppText>
          </Pressable>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.sm }}
      >
        {/* Title */}
        <View>
          <TextInput
            ref={titleRef}
            value={title}
            onChangeText={setTitle}
            placeholder="Event title"
            placeholderTextColor={colors.textSecondary}
            autoFocus={!editing}
            returnKeyType="next"
            accessibilityLabel="Event title"
            maxLength={120}
            style={{
              height: 54,
              fontFamily: fonts.bold,
              fontSize: 24,
              letterSpacing: -0.5,
              color: colors.textPrimary,
              borderBottomWidth: 2,
              borderBottomColor: titleError ? colors.danger : colors.primary,
              paddingHorizontal: 2,
            }}
          />
          {titleError ? (
            <AppText variant="caption" color="danger" style={{ marginTop: 4 }} accessibilityLiveRegion="polite">
              {titleError}
            </AppText>
          ) : null}
        </View>

        {/* Description */}
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Add a description"
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel="Description"
          multiline
          maxLength={1000}
          style={[
            inputText,
            {
              minHeight: 64,
              textAlignVertical: 'top',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md + 2,
              paddingHorizontal: 14,
              paddingTop: 12,
              paddingBottom: 12,
              lineHeight: 20,
            },
          ]}
        />

        {/* Date, time, all-day, repeat */}
        <View style={[{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg - 2 }, shadows.card]}>
          <FieldRow icon="calendar-outline" label="Date" accent divider>
            <ValuePill label={relativeDayLabel(day)} accessibilityLabel={`Date, ${relativeDayLabel(day)}. Change`} onPress={() => setSheet('date')} />
          </FieldRow>
          {!allDay ? (
            <FieldRow icon="time-outline" label="Time" accent divider>
              <ValuePill label={formatTime(start)} accent accessibilityLabel={`Starts ${formatTime(start)}. Change`} onPress={() => chooseTime('start')} />
              <Ionicons name="arrow-forward" size={14} color={colors.textSecondary} />
              <ValuePill label={formatTime(end)} accessibilityLabel={`Ends ${formatTime(end)}. Change`} onPress={() => chooseTime('end')} />
            </FieldRow>
          ) : null}
          <FieldRow icon="sunny-outline" label="All-day" divider>
            <Switch
              value={allDay}
              onValueChange={setAllDay}
              accessibilityLabel="All-day"
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </FieldRow>
          <FieldRow icon="repeat-outline" label="Repeat" onPress={() => setSheet('repeat')} accessibilityLabel={`Repeat, ${repeatLabel(repeat, start)}. Change`}>
            <AppText variant="label" color="textSecondary" style={{ fontSize: 14 }} numberOfLines={1}>
              {repeatLabel(repeat, start)}
            </AppText>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </FieldRow>
        </View>

        {clashes.length ? (
          <View accessibilityRole="alert" style={{ backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Ionicons name="warning-outline" size={18} color={colors.warning} style={{ marginTop: 1 }} />
              <AppText style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
                <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Time clash. </AppText>
                {`You already have ${clashes
                  .slice(0, 2)
                  .map((c) => `${c.title} (${formatTimeRange(c.start, c.end)})`)
                  .join(' and ')}${clashes.length > 2 ? ` and ${clashes.length - 2} more` : ''}. You can still save.`}
              </AppText>
            </View>
            {freeTimes.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                {freeTimes.map((f) => (
                  <Chip key={f.start.toISOString()} label={`${relativeDayLabel(f.start)}, ${formatTime(f.start)}`} selected={false} onPress={() => moveTo(f.start, f.end)} />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Location */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md + 2,
            paddingHorizontal: 14,
            minHeight: 52,
          }}
        >
          <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Add location"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Location"
            maxLength={200}
            style={[inputText, { flex: 1, fontFamily: fonts.medium, height: 50 }]}
          />
        </View>

        {/* Category */}
        <View style={{ gap: spacing.xs, marginTop: spacing.xxs }}>
          <AppText variant="label" color="textSecondary" style={{ fontFamily: fonts.semibold }}>
            Category
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityRole="radiogroup">
            {CATEGORIES.map((c) => (
              <Chip key={c} label={CATEGORY_LABEL[c]} dot={colors.category[c]} look="solid" selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
        </View>

        {/* Reminders */}
        <View style={{ gap: spacing.xs, marginTop: spacing.xxs }}>
          <AppText variant="label" color="textSecondary" style={{ fontFamily: fonts.semibold }}>
            Remind me
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {REMINDER_OPTIONS.map((o) => (
              <Chip key={o.minutes} label={o.label} selected={reminders.includes(o.minutes)} onPress={() => toggleReminder(o.minutes)} />
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Big save button */}
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: insets.bottom + spacing.md, backgroundColor: colors.background }}>
        <Button label={saving ? 'Saving…' : editing ? 'Save changes' : 'Save event'} onPress={save} loading={saving} fullWidth style={[{ minHeight: 56, borderRadius: radius.md + 2 }, shadows.glow]} />
      </View>

      <DatePickerSheet visible={sheet === 'date'} value={day} onChange={pickDay} onClose={() => setSheet(null)} />
      <TimePickerSheet visible={sheet === 'start'} title="Starts at" day={day} value={start} onChange={pickStart} onClose={() => setSheet(null)} />
      <TimePickerSheet
        visible={sheet === 'end'}
        title={`Ends at · ${formatTime(start)} start`}
        day={day}
        value={end}
        after={start}
        onChange={setEnd}
        onClose={() => setSheet(null)}
      />
      <OptionSheet visible={sheet === 'repeat'} title="Repeat" options={repeatOptions} value={repeat} onChange={setRepeat} onClose={() => setSheet(null)} />
    </KeyboardAvoidingView>
  );
}

