# ChronoAI — Mobile App (frontend)

An AI-powered personal calendar built with **React Native, Expo, TypeScript and Expo Router**.

**Status:** steps 1–6 are done: the design system, navigation, the **home dashboard** and the **calendar** (month, week and day). The remaining tabs show placeholders. See `docs/ARCHITECTURE.md` for the analysis, architecture, tokens and roadmap.

## Run it

You need **Node.js 18+** and the **Expo Go** app on your phone.

```bash
cd chronoai-app
npm install
npm run setup          # installs Expo Router, fonts, icons, navigation (versions matched to your Expo SDK)
npx expo install --fix # double-checks every version matches
npx expo start -c
```

Scan the QR code with Expo Go. If the phone can't connect, use `npx expo start -c --tunnel`.

## What to review on the home screen

- **Greeting, date and theme switch:** the moon/sun button switches between the **light and dark** themes.
- **Week strip:** tap a day to see its events. Today is outlined, and dots mark busy days.
- **Today's schedule card:** event count, hours booked, a progress bar, and the current or next event with a live countdown.
- **ChronoAI suggestion:** finds your next free slot (e.g. "You're free 2:15 – 6:30 PM…"). "Not now" dismisses it.
- **Today's events:** a timeline with category colours, attendees, and "Now" and "Next · in 25 min" labels. Finished events are dimmed.
- **Coming up:** the next 3 appointments, including one "added by AI".
- **The + button** opens the create-event placeholder as a modal.
- **Bottom navigation:** 5 tabs with an active pill and a raised AI button.

The sample data is generated relative to today, so the screen always looks current.

## What to review on the calendar screen

- **Month view:** tap any day to select it. Coloured dots show which categories happen that day, today is tinted, and days outside the month are faded. The selected day's timeline appears below.
- **Week view:** a 7-day time grid with today's column tinted and an orange current-time line. Tap a day's header to open it in Day view.
- **Day view:** a week strip on top and a full hour-by-hour timeline. Events that overlap sit side by side, like in Google Calendar.
- **Header:** the month, week or day title with a count of events (and hours booked in Week view). The arrows move by month, week or day depending on the view, and **Today** appears whenever you've moved away from today.
- **Tap any event** to open the event details placeholder. **+** opens New event.

The sample data now includes about a month of events: weekday standups, Tuesday team syncs, Mon/Wed/Fri runs and scattered one-offs, including two overlapping events tomorrow afternoon.

## Project structure

```
app/                Routes (Expo Router)
  _layout.tsx       Fonts, theme, root stack
  (tabs)/           Home · Calendar · AI Assistant · Reminders · Profile
  event/            new (modal) · [id] (details)
src/
  theme/            Design tokens + ThemeProvider (light/dark)
  components/ui/    Reusable building blocks
  components/events/  EventCard, WeekStrip
  components/calendar/  MonthGrid, WeekGrid, DayTimeline, header, legend
  components/navigation/  Floating TabBar
  features/home/    Home-only components
  data/             Sample data
  types/ utils/     Event model, date + scheduling helpers
docs/ARCHITECTURE.md
```

## Next steps
7. Create event → event details → AI assistant → reminders → profile → splash and onboarding.
8. Connect to the backend, but only after the design is approved.
