import type { CalendarEvent } from '../types/event';

// Passes an AI draft from the chat to the "New event" form (Edit button).
// Dates can't travel in a URL nicely, so the draft waits here for one pick-up.
let pending: Partial<CalendarEvent> | null = null;

export function handOffDraft(draft: Partial<CalendarEvent>) {
  pending = draft;
}

export function takeDraft(): Partial<CalendarEvent> | undefined {
  const d = pending ?? undefined;
  pending = null;
  return d;
}
