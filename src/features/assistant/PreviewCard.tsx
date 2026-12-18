import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import type { IconName } from '../../components/ui/Button';
import { repeatLabel } from '../../store/repeat';
import { fromRRule } from '../../store/eventMapping';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { CATEGORY_LABEL, reminderLabel } from '../../types/event';
import { useSettings } from '../../store/SettingsProvider';
import type { CalendarEvent } from '../../types/event';
import { formatDuration, formatLongDate, formatTime, formatTimeRange, relativeDayLabel } from '../../utils/date';
import type { AiDraft, AiParseResult } from './types';

export function draftStart(d: AiDraft): Date | null {
  return d.startsAt ? new Date(d.startsAt) : d.date ? new Date(`${d.date}T00:00:00`) : null;
}

function hhmm12(t: string | null): string {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Removes near-duplicate questions/notes from the AI. */
export function unique(list: string[]): string[] {
  const seen = new Set<string>();
  return list.filter((q) => {
    const key = q.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function Row({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name={icon} size={14} color={colors.textSecondary} />
      <AppText style={{ fontSize: 13, flex: 1 }}>{text}</AppText>
    </View>
  );
}

export function Sparkle({ size = 28 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#8B7CFF', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="sparkles" size={size * 0.5} color="#FFFFFF" />
    </View>
  );
}

interface PreviewCardProps {
  result: AiParseResult;
  savedId?: string;
  saving?: boolean;
  /** Existing events this one overlaps. */
  conflicts?: CalendarEvent[];
  /** Free times to offer instead. */
  alternatives?: { start: Date; end: Date }[];
  onPickTime?: (start: Date, end: Date) => void;
  /** An existing event that looks like the same one. */
  duplicate?: CalendarEvent;
  onOpenExisting?: () => void;
  onConfirm: () => void;
  onEdit: () => void;
  onOpen: () => void;
}

/** "Here's your event. Does this look right?" with Edit / Confirm & save. */
export function PreviewCard({ result, savedId, saving, conflicts = [], alternatives = [], onPickTime, duplicate, onOpenExisting, onConfirm, onEdit, onOpen }: PreviewCardProps) {
  const { colors, shadows } = useTheme();
  const { defaultReminder } = useSettings();
  const d = result.draft;
  const start = draftStart(d);
  const mins = d.startsAt && d.endsAt ? Math.round((new Date(d.endsAt).getTime() - new Date(d.startsAt).getTime()) / 60000) : null;
  const repeat = fromRRule(d.recurrenceRule);
  const notes = unique([...result.warnings, ...result.assumptions]).slice(0, 2);
  const tint = colors.category[d.category];

  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' }}>
      <Sparkle />
      <View
        accessibilityLabel="Event preview"
        style={[{ flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14, gap: 10 }, shadows.card]}
      >
        <AppText style={{ fontSize: 14, lineHeight: 20 }}>{savedId ? 'Saved to your calendar.' : 'Here’s your event. Does this look right?'}</AppText>

        <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: 14, padding: 12, flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 4, borderRadius: 2, backgroundColor: tint }} />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <AppText variant="bodyStrong" style={{ flex: 1, fontSize: 16, fontFamily: fonts.bold }}>
                {d.title}
              </AppText>
              <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.primarySoft }}>
                <AppText variant="caption" style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 11 }}>
                  {CATEGORY_LABEL[d.category]}
                </AppText>
              </View>
            </View>
            {start ? <Row icon="calendar-outline" text={`${formatLongDate(start)} ${start.getFullYear()}`} /> : null}
            <Row
              icon="time-outline"
              text={d.allDay ? 'All day' : `${hhmm12(d.startTime)}${d.endTime ? ` – ${hhmm12(d.endTime)}` : ''}${mins ? ` · ${formatDuration(mins)}` : ''}`}
            />
            {repeat !== 'none' && start ? <Row icon="repeat-outline" text={repeatLabel(repeat, start)} /> : null}
            {d.location ? <Row icon="location-outline" text={d.location} /> : null}
            {d.attendees.length ? <Row icon="people-outline" text={`With ${d.attendees.join(', ')}`} /> : null}
            {!d.allDay && defaultReminder ? <Row icon="notifications-outline" text={`Reminder ${reminderLabel(defaultReminder)}`} /> : null}
          </View>
        </View>

        {!savedId && duplicate ? (
          <View accessibilityRole="alert" style={{ backgroundColor: colors.dangerSoft, borderRadius: 14, padding: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Ionicons name="copy-outline" size={18} color={colors.danger} style={{ marginTop: 1 }} />
              <AppText style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
                <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Looks like a duplicate. </AppText>
                {`You already have “${duplicate.title}” ${relativeDayLabel(duplicate.start).toLowerCase().startsWith('to') ? relativeDayLabel(duplicate.start).toLowerCase() : `on ${relativeDayLabel(duplicate.start)}`}${duplicate.allDay ? ' (all day)' : `, ${formatTimeRange(duplicate.start, duplicate.end)}`}.`}
              </AppText>
            </View>
            <Button label="Open the existing event" icon="open-outline" variant="secondary" size="sm" onPress={() => onOpenExisting?.()} />
          </View>
        ) : null}

        {!savedId && !duplicate && conflicts.length ? (
          <View accessibilityRole="alert" style={{ backgroundColor: colors.warningSoft, borderRadius: 14, padding: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Ionicons name="warning-outline" size={18} color={colors.warning} style={{ marginTop: 1 }} />
              <AppText style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
                <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Time clash. </AppText>
                {`You already have ${conflicts
                  .slice(0, 2)
                  .map((c) => `${c.title} (${formatTimeRange(c.start, c.end)})`)
                  .join(' and ')}${conflicts.length > 2 ? ` and ${conflicts.length - 2} more` : ''}.`}
              </AppText>
            </View>
            {alternatives.length ? (
              <>
                <AppText variant="caption" color="textSecondary" style={{ fontFamily: fonts.semibold }}>
                  Free instead:
                </AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {alternatives.map((a) => (
                    <Button
                      key={a.start.toISOString()}
                      label={`${relativeDayLabel(a.start)}, ${formatTime(a.start)}`}
                      icon="time-outline"
                      variant="secondary"
                      size="sm"
                      onPress={() => onPickTime?.(a.start, a.end)}
                    />
                  ))}
                </View>
              </>
            ) : null}
          </View>
        ) : null}

        {notes.map((n) => (
          <AppText key={n} variant="caption" color="textSecondary">
            {n}
          </AppText>
        ))}

        {savedId ? (
          <Button label="View event" icon="open-outline" variant="secondary" onPress={onOpen} fullWidth />
        ) : (
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <Button label="Edit" variant="secondary" onPress={onEdit} style={{ flex: 1 }} disabled={saving} />
            <Button label={duplicate || conflicts.length ? 'Save anyway' : 'Confirm & save'} icon="checkmark" onPress={onConfirm} loading={saving} style={{ flex: 1.6 }} />
          </View>
        )}
      </View>
    </View>
  );
}

interface ClarifyCardProps {
  result: AiParseResult;
  onPick: (addition: string) => void;
}

/** "I need a bit more detail" with quick answers. */
export function ClarifyCard({ result, onPick }: ClarifyCardProps) {
  const { colors } = useTheme();
  const question = unique(result.questions)[0] ?? 'Could you tell me a little more?';
  const missing = result.missingFields;
  const quick: { label: string; add: string }[] = [];
  if (missing.includes('date')) quick.push({ label: 'Today', add: 'today' }, { label: 'Tomorrow', add: 'tomorrow' });
  if (missing.includes('startTime')) quick.push({ label: '9:00 AM', add: 'at 9 AM' }, { label: '1:00 PM', add: 'at 1 PM' }, { label: '6:00 PM', add: 'at 6 PM' });

  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' }}>
      <Sparkle />
      <View style={{ flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="help" size={14} color={colors.warning} />
          </View>
          <AppText variant="bodyStrong" style={{ fontFamily: fonts.bold }}>
            I need a bit more detail
          </AppText>
        </View>
        <AppText style={{ fontSize: 14, lineHeight: 20 }}>
          {result.draft.title ? `“${result.draft.title}” sounds good. ${question}` : question}
        </AppText>
        {quick.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {quick.map((q) => (
              <Button key={q.label} label={q.label} variant="secondary" size="sm" onPress={() => onPick(q.add)} />
            ))}
          </View>
        ) : null}
        <AppText variant="caption" color="textSecondary">
          Or type your answer below. Nothing is saved until you confirm.
        </AppText>
      </View>
    </View>
  );
}
