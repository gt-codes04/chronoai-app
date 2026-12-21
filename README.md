# ChronoAI — AI calendar app (Android)

**Type or say "Lunch with Sara tomorrow at 1" and ChronoAI turns it into a calendar event, checks it for clashes, shows you a preview, and saves it only when you confirm.**

A full-stack mobile calendar built with **React Native, Expo and TypeScript**, backed by a **Node.js + Express** API, **Supabase** (PostgreSQL + Auth) and the **Claude API**.

- **Backend repository:** [gt-codes04/chronoai-backend](https://github.com/gt-codes04/chronoai-backend)
- **Live API:** https://chronoai-backend.onrender.com/api/v1/health
- **Platform:** Android (installable APK built with EAS Build)

| Home | Calendar | AI assistant | Reminders | Profile |
|---|---|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Calendar](docs/screenshots/calendar.png) | ![AI assistant](docs/screenshots/assistant.png) | ![Reminders](docs/screenshots/reminders.png) | ![Profile](docs/screenshots/profile.png) |

## Features

**Calendar**
- Month, week and day views; overlapping events sit side by side, with a live current-time line.
- Create, edit and delete events, with categories, location, attendees and notes.
- Repeating events: daily, weekdays, weekly, monthly and yearly (stored once as an RRULE, expanded on the phone).
- Android's clock-dial time picker, themed in ChronoAI's colours.

**AI scheduling**
- Natural-language requests in a chat screen, typed or **spoken** (🎤 speech-to-text).
- Every request becomes a **validated preview** first; nothing is saved until you tap **Confirm**.
- ChronoAI **reads the preview aloud** (text-to-speech), and asks a follow-up question when a detail is missing ("What time?").
- **Clash detection** with two suggested free times, and **duplicate warnings** ("You already have Mum's Birthday on 3 March").
- A daily **AI plan** on the Home screen: a one-line summary of your day, priorities, and your next free block.

**Reminders**
- Local notifications at exact times, which arrive **even when the app is closed**.
- A Reminders tab with Today, Upcoming and Completed lists, plus **Snooze 10 min**.
- A default reminder time and an on/off switch in Profile.

**Account and polish**
- Email sign-up and login (Supabase Auth); each user sees only their own events.
- Light, dark and system themes, remembered between launches; first-launch welcome slides.
- Works offline from a local cache, with a clear "can't reach the server" banner and tap-to-retry.

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Android phone: ChronoAI (React Native + Expo)"]
    UI[Screens<br/>Home · Calendar · AI · Reminders · Profile]
    Store[EventsProvider<br/>cache + repeat expansion]
    Notif[Local notifications<br/>exact alarms]
    Voice[Speech-to-text<br/>Text-to-speech]
  end
  subgraph Render["Render: Express API (TypeScript)"]
    Auth[Token check]
    Val[zod validation]
    Svc[Services]
    AI[Claude integration<br/>strict tool schema]
  end
  Supa[(Supabase<br/>PostgreSQL + Auth<br/>Row Level Security)]
  Claude[Claude API]

  UI --> Store --> Auth
  UI --> Notif
  Voice --> UI
  Auth --> Val --> Svc
  Svc --> Supa
  Svc --> AI --> Claude
  UI -. sign in .-> Supa
```

**How an AI request flows:** the app sends your sentence and time zone to `POST /ai/parse-event` → the backend asks Claude to fill a **strict JSON schema** (missing details must be `null`, never invented) → the result is validated with zod and checked for impossible dates, times and durations → the app shows the preview, checks it against your calendar for clashes and duplicates, and reads it aloud → only **Confirm** sends it to `POST /events`, which validates it again before saving.

## Security

- The **Claude API key lives only on the server**; the app never sees it.
- The app holds only **public** values (Supabase URL, publishable key, API address). A check script (`npm run check-secrets` in the backend) confirms that no secret keys are in any file that would be uploaded.
- Every API call carries the user's Supabase token; the database's **Row Level Security** means a user can only ever read or change their own rows, even if the API had a bug.
- Input is validated on the phone **and** on the server; errors never expose internal details.

## Tech stack

| Layer | Technology |
|---|---|
| Mobile | React Native 0.88, Expo SDK 58, Expo Router, TypeScript |
| State | React context providers (events, auth, settings) + AsyncStorage cache |
| Device features | expo-notifications, expo-speech, expo-speech-recognition, @react-native-community/datetimepicker |
| Backend | Node.js 22, Express, TypeScript, zod, helmet, express-rate-limit |
| Data and auth | Supabase PostgreSQL + Auth, Row Level Security |
| AI | Claude API (`@anthropic-ai/sdk`) with strict tool use |
| Testing | Vitest + Supertest (60 tests), a live API check script, and a 20-sentence AI accuracy test |
| Delivery | Render (API), EAS Build (Android APK), GitHub |

## Run it yourself

You need **Node.js 20+** and an Android phone.

1. Set up and run the [backend](https://github.com/gt-codes04/chronoai-backend) (or use your own deployment).
2. Copy `.env.example` to `.env` and fill in:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_KEY=your-publishable-or-anon-key
   EXPO_PUBLIC_API_URL=https://your-backend.onrender.com/api/v1
   ```
3. Install and start:
   ```bash
   npm install
   npx expo start -c --tunnel
   ```
   Scan the QR code with **Expo Go**. Voice input, the themed time picker and closed-app reminders need the installed app (step 4).
4. Build the Android app:
   ```bash
   npm install -g eas-cli
   eas build -p android --profile preview
   ```

## Project structure

```
app/                     Screens (Expo Router)
  (tabs)/                Home · Calendar · AI assistant · Reminders · Profile
  event/                 new (create / edit) · [id] (details)
  welcome.tsx            First-launch slides
  login.tsx · register.tsx
src/
  components/            ui/ · forms/ · events/ · calendar/ · navigation/
  features/              assistant/ · auth/ · events/ · home/
  store/                 Events, auth and settings providers; repeat expansion; reminder scheduler
  lib/                   API client, Supabase, notifications, voice, friendly errors
  theme/                 Design tokens and the light / dark theme
  utils/                 Dates, clash detection, free-time search, duplicate matching
assets/                  App icon, adaptive icon, splash and notification icons
```

## What I'd build next

- Two-way **Google Calendar and Google Tasks sync**.
- Push notifications from the server (so reminders also reach a second device).
- Shared calendars and invitations.

---
Built by **Guna Teja** in December 2026.
