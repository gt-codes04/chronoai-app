import type { EventCategory } from '../../types/event';

/** What POST /ai/parse-event returns (see the backend's aiSchedulingService). */
export interface AiDraft {
  title: string;
  description: string;
  location: string | null;
  attendees: string[];
  category: EventCategory;
  allDay: boolean;
  timezone: string;
  date: string | null; // YYYY-MM-DD
  startTime: string | null; // HH:MM
  endTime: string | null;
  startsAt: string | null; // ISO
  endsAt: string | null;
  recurrenceRule: string | null;
}

export interface AiParseResult {
  status: 'needs_confirmation' | 'needs_more_info';
  draft: AiDraft;
  missingFields: ('title' | 'date' | 'startTime')[];
  questions: string[];
  warnings: string[];
  assumptions: string[];
  eventPayload: Record<string, unknown> | null;
}

export type ChatMessage =
  | { id: string; kind: 'user'; text: string; failed?: boolean }
  | { id: string; kind: 'text'; text: string; tone?: 'normal' | 'error' }
  | { id: string; kind: 'preview'; request: string; result: AiParseResult; savedId?: string }
  | { id: string; kind: 'clarify'; request: string; result: AiParseResult };
