# ChronoAI — UI Architecture

This document covers steps 1–4 of the frontend plan: requirements analysis, UI architecture, design tokens and navigation. Step 5 (the home screen) is implemented in code.

## 1. Requirements analysis

**Product:** an AI-powered personal calendar. Its job is to show *what's next* at a glance, make scheduling effortless (natural language plus a fast form), and remind reliably.

**Design direction, and how it's interpreted:**

| Inspiration | What ChronoAI takes from it | What it does NOT copy |
|---|---|---|
| Fantastical | A week strip above the agenda, a calm list-first day view, natural-language entry as a first-class action | Its layouts, colours, branding |
| Google Calendar | Month/week/day views, colour-coded categories, recurring events, reminders | Its visual style |
| AI assistants | A chat with suggested prompts and structured **preview cards** that require confirmation | Any brand's chat UI |
| Productivity dashboards | A summary card (load, progress, next event) and a proactive suggestion card | Generic dashboard clutter |

**ChronoAI's own identity:** indigo as a confident single brand colour, a soft-purple accent reserved for **AI** moments (so users learn that purple means AI), generous whitespace, rounded 20 px cards with very soft shadows, a floating tab bar with a raised AI button, and Inter type.

**Users and key tasks:**
1. Check today, ideally in under 3 seconds → home: summary card plus timeline.
2. Add an event in under 10 seconds → AI assistant (type a sentence) or quick-add button (form).
3. Plan the week or month → calendar with month, week and day views.
4. Never miss things → reminders tab and notification settings.

**Non-functional requirements:** light and dark themes, accessible controls (44 px+ touch targets, screen-reader labels, reduced-motion support), responsive Android layouts, TypeScript throughout, reusable components, no backend until the design is approved.

### Accessibility note on the palette
Secondary text `#8A94A6` on white has a contrast of about **3:1**, below the **4.5:1** WCAG AA minimum for small text. It's used as specified, but it affects captions and inactive tab labels. **Recommendation:** darken it to `#6B7488` (about 4.6:1), which looks almost identical. It's a one-line change in `src/theme/tokens.ts`.

## 2. UI architecture

```
chronoai-app/
├── app/                         Expo Router: every file is a route
│   ├── _layout.tsx              Root: fonts, theme, safe area, root stack
│   ├── (tabs)/                  The 5 bottom tabs
│   │   ├── _layout.tsx          Tabs + custom floating TabBar
│   │   ├── index.tsx            Home dashboard            ← step 5 (done)
│   │   ├── calendar.tsx         Calendar (month/week/day) ← step 6 (done)
│   │   ├── assistant.tsx        AI assistant
│   │   ├── reminders.tsx        Reminders
│   │   └── profile.tsx          Profile & settings
│   └── event/
│       ├── new.tsx              Create event (modal)
│       └── [id].tsx             Event details
├── src/
│   ├── theme/                   Design system
│   │   ├── tokens.ts            Colours (light/dark), spacing, radius, type, shadows, motion
│   │   └── ThemeProvider.tsx    useTheme(): colours for the active theme + mode switch
│   ├── components/
│   │   ├── ui/                  Generic building blocks (no app knowledge)
│   │   │   ├── AppText.tsx      Text with typography variants
│   │   │   ├── Card.tsx         Rounded surface with soft shadow
│   │   │   ├── Button.tsx       Primary / secondary / ghost
│   │   │   ├── IconButton.tsx   Round icon-only button (always labelled)
│   │   │   ├── Avatar.tsx       Initials avatar + overlapping group
│   │   │   ├── Tag.tsx          Small tinted label
│   │   │   ├── PressableScale.tsx  Press feedback animation
│   │   │   ├── FadeIn.tsx       Entrance animation (respects reduce motion)
│   │   │   ├── Screen.tsx       Safe area + scroll + tab-bar padding
│   │   │   ├── SectionHeader.tsx
│   │   │   ├── SegmentedControl.tsx  Month / Week / Day switch
│   │   │   └── ComingSoon.tsx   Placeholder for screens not built yet
│   │   ├── navigation/TabBar.tsx   Floating bar, active pill, raised AI tab
│   │   ├── calendar/            Calendar views
│   │   │   ├── CalendarHeader.tsx  Title + Today / previous / next
│   │   │   ├── MonthGrid.tsx    Month view with category dots
│   │   │   ├── WeekGrid.tsx     7-day time grid
│   │   │   ├── DayTimeline.tsx  Hour grid; overlapping events side by side
│   │   │   └── CategoryLegend.tsx
│   │   └── events/              Calendar-specific pieces shared by screens
│   │       ├── EventCard.tsx    Timeline card (time, colour bar, people)
│   │       └── WeekStrip.tsx    Mon–Sun day picker with event dots
│   ├── features/home/           Components only the home screen uses
│   ├── data/sampleData.ts       Realistic sample events (relative to today)
│   ├── types/event.ts           Event model shared with the future API
│   └── utils/                   Date formatting, free-slot finder
└── docs/ARCHITECTURE.md
```

**Layering rules:**
- `components/ui` knows nothing about events. It's the design system in code.
- `components/events` knows about events and is reused by home, calendar and details.
- `features/<screen>` holds pieces used by one screen only.
- **Screens (`app/`) only compose.** Data comes from `src/data` today and will come from the backend API later through hooks such as `useEvents()`, without changing the screens.

## 3. Design tokens (`src/theme/tokens.ts`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `primary` | `#635BFF` | `#7A73FF` | Brand, active states, main buttons |
| `secondary` | `#8B7CFF` | `#A396FF` | **AI only:** suggestions, assistant |
| `background` | `#F8F9FC` | `#0D111C` | Screen background |
| `surface` | `#FFFFFF` | `#161B29` | Cards, tab bar |
| `textPrimary` | `#172033` | `#F3F5FA` | Headings, body |
| `textSecondary` | `#8A94A6` | `#98A2B6` | Captions (see the contrast note above) |
| `success` | `#16A34A` | `#34C77B` | Done, confirmed |
| `warning` | `#F97316` | `#FB923C` | Reminders due, conflicts |
| `danger` | `#E5484D` | `#F26D71` | Delete |

**Event categories:** work = indigo, personal = orange, health = green, social = purple. Every colour has a `*Soft` tint for backgrounds.

**Other tokens:**
- **Spacing:** 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40.
- **Radius:** 10 / 14 / 20 / 28 / pill.
- **Type:** Inter in 8 roles (display 30, title 22, heading 17, body 15, bodyStrong 15, label 13, caption 12, overline 11).
- **Shadows:** `card` (soft, 6 px offset) and `floating` (tab bar, FAB). In dark mode, shadows become black at a higher opacity.
- **Motion:** 150 / 250 / 400 ms, press scale 0.97, and entrance fade-up of 12 px. All entrance motion is skipped when the phone's **Reduce motion** setting is on.

## 4. Navigation

- **Root stack** (`app/_layout.tsx`): `(tabs)`, `event/new` (slides up as a modal) and `event/[id]`. Onboarding will be added as the first route in a later step.
- **Bottom tabs** (`app/(tabs)/_layout.tsx`): Home · Calendar · AI Assistant · Reminders · Profile.
  - **A custom floating tab bar:** a rounded white surface with a soft shadow, sitting above the safe area.
  - **The active tab** gets a soft-indigo pill behind a filled icon and an indigo label. Inactive tabs show outline icons in grey.
  - **AI Assistant** is a raised indigo circle in the centre, the app's signature action.
  - Each tab has `accessibilityRole="tab"`, a selected state and a label for screen readers.
- **Quick add:** a floating "+" button on home opens `event/new`.

## Build roadmap

| Step | Scope | Status |
|---|---|---|
| 1–4 | Analysis, architecture, tokens, navigation | ✅ Done |
| 5 | Home dashboard | ✅ Done |
| 6 | Calendar: month, week and day views | ✅ Done, ready for review |
| 7 | Create event, event details, AI assistant, reminders, profile, splash & onboarding | One by one |
| — | Connect to the backend API | Only after the design is approved |
