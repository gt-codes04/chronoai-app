import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { friendlyError } from '../../src/lib/errors';
import { EventForm } from '../../src/features/events/EventForm';
import { takeDraft } from '../../src/store/draftHandoff';
import { useEvents } from '../../src/store/EventsProvider';

/** Day keys look like "2026-12-08". */
function parseDayKey(key?: string): Date | undefined {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return undefined;
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Create a new event, or edit one when opened with ?id=…
export default function NewEventScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; date?: string; draft?: string }>();
  const { addEvent, updateEvent, getSeries } = useEvents();
  const existing = params.id ? getSeries(String(params.id)) : undefined;
  const [saving, setSaving] = useState(false);
  // An AI draft opened with "Edit" in the chat (picked up once).
  const [prefill] = useState(() => (params.draft ? takeDraft() : undefined));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <EventForm
      initial={existing}
      prefill={prefill}
      initialDay={parseDayKey(params.date ? String(params.date) : undefined)}
      saving={saving}
      onCancel={close}
      onSave={async (input) => {
        setSaving(true);
        try {
          if (existing && params.id) {
            await updateEvent(String(params.id), input);
            close();
          } else {
            const created = await addEvent(input);
            // Show the new event's details in place of the form.
            router.replace(`/event/${created.id}`);
          }
        } catch (e) {
          setSaving(false);
          Alert.alert("Couldn't save", friendlyError(e));
        }
      }}
    />
  );
}
