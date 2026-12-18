import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '../../src/components/navigation/constants';
import { AppText } from '../../src/components/ui/AppText';
import { ClarifyCard, draftStart, PreviewCard, Sparkle, unique } from '../../src/features/assistant/PreviewCard';
import type { AiParseResult, ChatMessage } from '../../src/features/assistant/types';
import { api, ApiError } from '../../src/lib/api';
import { useAuth } from '../../src/store/AuthProvider';
import { handOffDraft } from '../../src/store/draftHandoff';
import { fromRRule } from '../../src/store/eventMapping';
import { useEvents, type EventInput } from '../../src/store/EventsProvider';
import { useSettings } from '../../src/store/SettingsProvider';
import { friendlyError as sharedFriendlyError } from '../../src/lib/errors';
import { speak, startListening, stopSpeaking, voiceInputAvailable } from '../../src/lib/voice';
import { useTheme } from '../../src/theme/ThemeProvider';
import { findConflicts, suggestFreeSlots } from '../../src/utils/conflicts';
import { findDuplicate } from '../../src/utils/duplicates';
import { formatTime, relativeDayLabel } from '../../src/utils/date';
import { fonts, spacing } from '../../src/theme/tokens';

const SUGGESTIONS = [
  { label: 'Lunch tomorrow at 1', text: 'Lunch with Priya tomorrow at 1 PM' },
  { label: 'Gym every Monday', text: 'Gym every Monday at 7 AM' },
  { label: 'Dentist on Friday', text: 'Dentist appointment on Friday at 10 AM' },
  { label: 'Call mum', text: 'Call mum tomorrow' },
];

let nextId = 0;
const newId = () => `m${Date.now().toString(36)}${(nextId++).toString(36)}`;

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function relativeLabel(d: Date): string {
  return `${relativeDayLabel(d)}, ${formatTime(d)}`;
}

/** AI draft → the app's event fields. */
function toEventInput(r: AiParseResult, defaultReminder = 30): EventInput {
  const d = r.draft;
  const start = new Date(d.startsAt as string);
  const end = new Date(d.endsAt as string);
  const repeat = fromRRule(d.recurrenceRule);
  return {
    title: d.title,
    description: d.description || undefined,
    location: d.location ?? undefined,
    start,
    end,
    allDay: d.allDay || undefined,
    category: d.category,
    repeat: repeat === 'none' ? undefined : repeat,
    attendees: d.attendees.length ? d.attendees : undefined,
    reminderMinutes: d.allDay || !defaultReminder ? [] : [defaultReminder],
    createdByAI: true,
  };
}

/** One short sentence ChronoAI reads aloud for a preview or a question. */
function spokenSummary(result: AiParseResult): string {
  const d = result.draft;
  if (result.status !== 'needs_confirmation') return unique(result.questions)[0] ?? 'I need a bit more detail.';
  const start = draftStart(d);
  const when = start ? (d.allDay ? `${relativeDayLabel(start)}, all day` : `${relativeDayLabel(start)} at ${formatTime(start)}`) : '';
  return `${d.title}${when ? `, ${when}` : ''}. Tap Confirm to save it.`;
}

function friendlyError(e: unknown): { text: string; offline: boolean } {
  if (e instanceof ApiError) {
    if (e.offline) return { text: e.message, offline: true };
    if (e.code === 'AI_NOT_CONFIGURED') return { text: 'The AI is switched off on the server (no Anthropic key yet).', offline: false };
    if (e.status === 429) return { text: 'That was a lot of requests. Please wait a minute and try again.', offline: false };
    return { text: sharedFriendlyError(e), offline: false };
  }
  return { text: 'Something went wrong. Please try again.', offline: false };
}

export default function AssistantScreen() {
  const router = useRouter();
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { firstName } = useAuth();
  const { addEvent, events } = useEvents();
  const { defaultReminder, speakPreviews } = useSettings();
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [offline, setOffline] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  // When the AI asked a question, the next message is read together with the original request.
  const pendingRequest = useRef<string | null>(null);
  // Voice input (installed app only).
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const stopListeningRef = useRef<(() => void) | null>(null);
  useEffect(() => () => {
    stopListeningRef.current?.();
    stopSpeaking();
  }, []);

  const scrollToEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

  const send = useCallback(
    async (raw: string, opts: { userText?: string; retryOf?: string } = {}) => {
      const text = raw.trim();
      if (!text || thinking) return;
      const userText = opts.userText ?? text;
      const userId = opts.retryOf ?? newId();
      setInput('');
      setMessages((m) =>
        opts.retryOf ? m.map((x) => (x.id === userId ? { ...x, failed: false } : x)) : [...m, { id: userId, kind: 'user', text: userText }],
      );
      setThinking(true);
      scrollToEnd();

      // Combine with the earlier request if the AI was waiting for an answer.
      const request = pendingRequest.current ? `${pendingRequest.current}. ${text}` : text;

      try {
        const res = await api<{ data: AiParseResult }>('POST', '/ai/parse-event', { text: request, timezone: deviceTimeZone() });
        setOffline(false);
        const result = res.data;
        if (result.status === 'needs_confirmation') {
          pendingRequest.current = null;
          setMessages((m) => [...m, { id: newId(), kind: 'preview', request, result }]);
          if (speakPreviews) speak(spokenSummary(result));
        } else {
          pendingRequest.current = request;
          setMessages((m) => [...m, { id: newId(), kind: 'clarify', request, result }]);
          if (speakPreviews) speak(spokenSummary(result));
        }
      } catch (e) {
        const { text: msg, offline: isOffline } = friendlyError(e);
        if (isOffline) {
          setOffline(true);
          setMessages((m) => m.map((x) => (x.id === userId ? { ...x, failed: true } : x)));
        } else {
          if (e instanceof ApiError && e.code === 'NOT_A_SCHEDULING_REQUEST') pendingRequest.current = null;
          setMessages((m) => [...m, { id: newId(), kind: 'text', text: msg, tone: 'error' }]);
        }
      } finally {
        setThinking(false);
        scrollToEnd();
      }
    },
    [thinking, speakPreviews],
  );

  // 🎤 Tap to speak; tap again to stop. What you say appears in the box, then is sent.
  const toggleListening = async () => {
    if (listening) {
      stopListeningRef.current?.();
      return;
    }
    setVoiceError(null);
    setListening(true);
    let heard = '';
    stopListeningRef.current = await startListening({
      onText: (text, isFinal) => {
        heard = text;
        setInput(text);
        if (isFinal) stopListeningRef.current?.();
      },
      onError: (message) => setVoiceError(message),
      onEnd: () => {
        setListening(false);
        stopListeningRef.current = null;
        if (heard.trim()) send(heard);
      },
    });
  };

  const confirm = async (msg: Extract<ChatMessage, { kind: 'preview' }>) => {
    stopSpeaking();
    setSavingId(msg.id);
    try {
      const saved = await addEvent(toEventInput(msg.result, defaultReminder));
      setMessages((m) => m.map((x) => (x.id === msg.id && x.kind === 'preview' ? { ...x, savedId: saved.id } : x)));
    } catch (e) {
      setMessages((m) => [...m, { id: newId(), kind: 'text', text: `Couldn't save: ${friendlyError(e).text}`, tone: 'error' }]);
    } finally {
      setSavingId(null);
      scrollToEnd();
    }
  };

  /** Moves a preview to a free time the user picked. */
  const pickTime = (msgId: string, start: Date, end: Date) => {
    const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setMessages((m) =>
      m.map((x) =>
        x.id === msgId && x.kind === 'preview'
          ? {
              ...x,
              result: {
                ...x.result,
                draft: { ...x.result.draft, startsAt: start.toISOString(), endsAt: end.toISOString(), date: ymd(start), startTime: hm(start), endTime: hm(end) },
                // The old notes were about the old time.
                assumptions: [`Moved to a free time: ${relativeLabel(start)}.`],
                warnings: [],
              },
            }
          : x,
      ),
    );
  };

  const edit = (msg: Extract<ChatMessage, { kind: 'preview' }>) => {
    handOffDraft(toEventInput(msg.result, defaultReminder));
    router.push({ pathname: '/event/new', params: { draft: '1' } });
  };

  const empty = messages.length === 0;
  const bottomSpace = TAB_BAR_SPACE + insets.bottom;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior="padding">
      {/* Header */}
      <View style={{ paddingTop: insets.top + spacing.sm, paddingBottom: 14, paddingHorizontal: spacing.lg, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View>
          <Sparkle size={44} />
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: offline ? colors.textSecondary : colors.success, borderWidth: 2, borderColor: colors.surface }} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText accessibilityRole="header" style={{ fontSize: 18, fontFamily: fonts.bold }}>
            ChronoAI
          </AppText>
          <AppText color="textSecondary" style={{ fontSize: 13 }}>
            {offline ? 'Waiting for connection' : 'Your scheduling assistant'}
          </AppText>
        </View>
      </View>

      {offline ? (
        <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: spacing.md, marginTop: spacing.sm, backgroundColor: colors.warningSoft, borderRadius: 16, padding: 10 }}>
          <Ionicons name="cloud-offline-outline" size={20} color={colors.warning} />
          <AppText style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
            <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Can’t reach the server. </AppText>
            Your calendar still works; AI scheduling needs the connection.
          </AppText>
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.lg }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {/* Welcome */}
        <View style={{ alignSelf: 'flex-start', maxWidth: '85%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, borderBottomLeftRadius: 6, padding: 12 }}>
          <AppText style={{ fontSize: 14, lineHeight: 20 }}>
            {`Hi${firstName ? ` ${firstName}` : ''}! Tell me what to plan, in your own words. I’ll show you a preview before anything is saved.`}
          </AppText>
        </View>

        {empty ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {SUGGESTIONS.map((s) => (
              <Pressable
                key={s.label}
                onPress={() => send(s.text)}
                accessibilityRole="button"
                accessibilityHint={`Sends: ${s.text}`}
                style={{ width: '48.5%', minHeight: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.primary + '44', backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}
              >
                <AppText style={{ fontSize: 13, fontFamily: fonts.semibold, color: colors.primary, textAlign: 'center' }}>{s.label}</AppText>
              </Pressable>
            ))}
          </View>
        ) : null}

        {messages.map((m) => {
          if (m.kind === 'user') {
            return (
              <View key={m.id} style={{ alignSelf: 'flex-end', alignItems: 'flex-end', gap: 4, maxWidth: '85%' }}>
                <View style={{ backgroundColor: m.failed ? colors.primary + '66' : colors.primary, borderRadius: 20, borderBottomRightRadius: 6, padding: 12 }}>
                  <AppText style={{ fontSize: 14, lineHeight: 20, color: '#FFFFFF' }}>{m.text}</AppText>
                </View>
                {m.failed ? (
                  <Pressable onPress={() => send(m.text, { retryOf: m.id })} accessibilityRole="button" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
                    <AppText variant="caption" color="danger" style={{ fontFamily: fonts.semibold }}>
                      Not sent · Tap to retry
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            );
          }
          if (m.kind === 'text') {
            return (
              <View key={m.id} style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start', maxWidth: '92%' }}>
                <Sparkle />
                <View style={{ flex: 1, backgroundColor: m.tone === 'error' ? colors.dangerSoft : colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, borderTopLeftRadius: 6, padding: 12 }}>
                  <AppText style={{ fontSize: 14, lineHeight: 20, color: m.tone === 'error' ? colors.danger : colors.textPrimary }}>{m.text}</AppText>
                </View>
              </View>
            );
          }
          if (m.kind === 'clarify') {
            return <ClarifyCard key={m.id} result={m.result} onPick={(add) => send(add)} />;
          }
          const d = m.result.draft;
          const start = d.startsAt ? new Date(d.startsAt) : null;
          const end = d.endsAt ? new Date(d.endsAt) : null;
          const clashes = !m.savedId && start && end && !d.allDay ? findConflicts(events, start, end) : [];
          const alternatives = clashes.length && start && end ? suggestFreeSlots(events, start, end, 2) : [];
          // Same event already in the calendar? (all-day drafts start at midnight of their date)
          const dupStart = start ?? (d.date ? new Date(`${d.date}T00:00:00`) : null);
          const duplicate = !m.savedId && dupStart ? findDuplicate(events, { title: d.title, start: dupStart, allDay: d.allDay }) : undefined;
          return (
            <PreviewCard
              key={m.id}
              result={m.result}
              conflicts={clashes}
              alternatives={alternatives}
              onPickTime={(s2, e2) => pickTime(m.id, s2, e2)}
              duplicate={duplicate}
              onOpenExisting={() => duplicate && router.push(`/event/${duplicate.id}`)}
              savedId={m.savedId}
              saving={savingId === m.id}
              onConfirm={() => confirm(m)}
              onEdit={() => edit(m)}
              onOpen={() => m.savedId && router.push(`/event/${m.savedId}`)}
            />
          );
        })}

        {thinking ? (
          <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
            <Sparkle />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <AppText color="textSecondary" style={{ fontSize: 13 }}>
                Thinking…
              </AppText>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Input */}
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.sm }}>
        {voiceError ? (
          <AppText color="danger" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4 }}>
            {voiceError}
          </AppText>
        ) : listening ? (
          <AppText color="primary" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4, fontFamily: fonts.semibold }}>
            Listening… speak now, or tap the microphone to stop.
          </AppText>
        ) : null}
        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 26, paddingLeft: 16, paddingRight: 6, paddingVertical: 6 }, shadows.card]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={listening ? 'Listening…' : pendingRequest.current ? 'Type or say your answer…' : voiceInputAvailable ? 'Type or tap 🎤 to speak…' : 'Ask ChronoAI to schedule…'}
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Message ChronoAI"
            returnKeyType="send"
            onSubmitEditing={() => send(input)}
            editable={!thinking}
            maxLength={500}
            style={{ flex: 1, minHeight: 40, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary }}
          />
          {voiceInputAvailable ? (
            <Pressable
              onPress={toggleListening}
              disabled={thinking}
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop listening' : 'Speak your request'}
              style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: listening ? colors.danger : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name={listening ? 'stop' : 'mic'} size={20} color={listening ? '#FFFFFF' : colors.primary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => send(input)}
            disabled={!input.trim() || thinking}
            accessibilityRole="button"
            accessibilityLabel="Send"
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: input.trim() && !thinking ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
      {/* Room for the floating tab bar (it hides while the keyboard is open). */}
      <KeyboardSpacer height={bottomSpace} />
    </KeyboardAvoidingView>
  );
}

/** Takes the tab bar's space normally, and none while the keyboard is open. */
function KeyboardSpacer({ height }: { height: number }) {
  const [open, setOpen] = useState(false);
  React.useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return <View style={{ height: open ? 0 : height }} />;
}
