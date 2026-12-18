import type { CalendarEvent } from '../types/event';
import { addDays, startOfDay } from '../utils/date';

// Realistic sample data, generated relative to today so the app always
// looks "live" during the design review. Replaced by the API later.

const today = startOfDay(new Date());

function at(dayOffset: number, hour: number, minute = 0): Date {
  const d = addDays(today, dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export const currentUser = {
  firstName: 'teja',
  fullName: 'Guna Teja',
  email: 'guna@example.com',
};

const featuredEvents: CalendarEvent[] = [
  // Today
  {
    id: 'evt-standup',
    title: 'Daily standup',
    start: at(0, 9, 30),
    end: at(0, 9, 45),
    category: 'work',
    location: 'Google Meet',
    attendees: ['Rahul', 'Priya', 'Arjun', 'Meera'],
    recurring: 'Weekdays',
  },
  {
    id: 'evt-design-review',
    title: 'Design review',
    start: at(0, 11, 0),
    end: at(0, 12, 0),
    category: 'work',
    location: 'Room 4 · 2nd floor',
    attendees: ['Meera', 'Rahul'],
  },
  {
    id: 'evt-lunch',
    title: 'Lunch with Priya',
    start: at(0, 13, 0),
    end: at(0, 14, 0),
    category: 'social',
    location: 'Café Mocha',
    attendees: ['Priya'],
  },
  {
    id: 'evt-run',
    title: 'Evening run',
    start: at(0, 18, 30),
    end: at(0, 19, 15),
    category: 'health',
    location: 'Lake Park',
    recurring: 'Mon, Wed, Fri',
  },

  // Coming up
  {
    id: 'evt-rahul',
    title: 'Project meeting with Rahul',
    start: at(1, 15, 0),
    end: at(1, 16, 0),
    category: 'work',
    attendees: ['Rahul'],
    createdByAI: true,
  },
  {
    id: 'evt-mom',
    title: 'Mom’s birthday dinner',
    start: at(2, 19, 30),
    end: at(2, 21, 30),
    category: 'personal',
    location: 'Home',
    attendees: ['Family'],
  },
  {
    id: 'evt-dentist',
    title: 'Dentist appointment',
    start: at(4, 10, 0),
    end: at(4, 10, 45),
    category: 'health',
    location: 'SmileCare Clinic',
  },
  {
    id: 'evt-sprint',
    title: 'Sprint planning',
    start: at(5, 10, 30),
    end: at(5, 12, 0),
    category: 'work',
    location: 'Room 2',
    attendees: ['Team'],
  },
];

// ---- A month of background events so calendar views look realistic ----

function generateMonth(): CalendarEvent[] {
  const out: CalendarEvent[] = [];
  for (let offset = -40; offset <= 40; offset++) {
    if (offset === 0) continue; // today's events are listed explicitly above
    const day = addDays(today, offset);
    const dow = day.getDay(); // 0 Sun … 6 Sat
    const weekday = dow >= 1 && dow <= 5;
    if (weekday) {
      out.push({ id: `gen-standup-${offset}`, title: 'Daily standup', start: at(offset, 9, 30), end: at(offset, 9, 45), category: 'work', location: 'Google Meet', recurring: 'Weekdays' });
    }
    if (dow === 2) {
      out.push({ id: `gen-sync-${offset}`, title: 'Team sync', start: at(offset, 16, 0), end: at(offset, 16, 45), category: 'work', location: 'Room 3', recurring: 'Tuesdays' });
    }
    if (dow === 1 || dow === 3 || dow === 5) {
      out.push({ id: `gen-run-${offset}`, title: 'Evening run', start: at(offset, 18, 30), end: at(offset, 19, 15), category: 'health', location: 'Lake Park', recurring: 'Mon, Wed, Fri' });
    }
  }
  return out;
}

const oneOffEvents: CalendarEvent[] = [
  { id: 'evt-code-review', title: 'Code review', start: at(1, 15, 30), end: at(1, 16, 15), category: 'work', attendees: ['Arjun'] },
  { id: 'evt-coffee', title: 'Coffee with Arjun', start: at(6, 8, 30), end: at(6, 9, 15), category: 'social', location: 'Blue Tokai' },
  { id: 'evt-qbr', title: 'Quarterly review', start: at(9, 14, 0), end: at(9, 16, 0), category: 'work', location: 'Board room' },
  { id: 'evt-yoga', title: 'Yoga class', start: at(12, 7, 0), end: at(12, 8, 0), category: 'health', location: 'Studio 9' },
  { id: 'evt-movie', title: 'Movie night', start: at(15, 20, 0), end: at(15, 22, 30), category: 'social', location: 'PVR Forum' },
  { id: 'evt-flight', title: 'Flight to Bengaluru', start: at(18, 6, 45), end: at(18, 9, 15), category: 'personal' },
  { id: 'evt-checkup', title: 'Annual check-up', start: at(-3, 10, 0), end: at(-3, 11, 0), category: 'health', location: 'City Hospital' },
  { id: 'evt-dinner', title: 'Dinner with friends', start: at(-6, 20, 0), end: at(-6, 22, 0), category: 'social', location: 'Toit' },
];

export const sampleEvents: CalendarEvent[] = [...featuredEvents, ...oneOffEvents, ...generateMonth()];
