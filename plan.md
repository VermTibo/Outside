# OUTSIDE — project plan

Updated: 10 December 2026

## Goal

Finish a clear, expressive weather app that helps people choose when to go outside. Preserve the existing features and text while improving Sunny, the layout, and reliability on phones.

## Current state

Implemented in the code; live device and service checks still need to confirm the complete experience:

- Today, Forecast, Plan, Sunny, and Profile tabs with icon navigation.
- Automatic location, manual city search, current weather, forecasts, and daylight information.
- An outdoor planner for walks, cycling, and errands, including cold-weather suggestions, departure/return times, activity-specific reasoning, and Best weather/Soonest ranking.
- Forecast explanations and a saved time-zone selector for weather, planning, daylight, and photo-report times.
- Weather-dependent scenery for Today and Sunny, including nighttime conditions.
- A redesigned Sunny with blinking, head turns, waving, breathing, a tap-triggered hop, and a side-to-side rub reaction.
- Level-based cheeks, shoes, hat, cape, and striped outfit, with progress cached locally and account syncing implemented. The requested one-time reset starts Sunny at level 0 with 0 XP; new progress is retained.
- Sky photography and recognition, a daily quiz, and evening reflection rewards.
- Supabase email/password login, Google OAuth, session persistence, and sign-out.
- A collapsible display-name editor connected to the profile database integration.

Recent type checking, linting, and iOS/Android/web exports passed. These checks do not replace testing the appearance and interactions on a phone.

## User feedback — 30 November 2026

Checked items below mean implemented in code. The remaining items are device checks, not confirmed results.

### Explain the forecast more clearly

- [x] Explain precipitation probability, amounts in millimetres, forecast periods, chart bars, and missing data.
- [x] Show the source and report freshness, and distinguish forecast estimates from guaranteed conditions.
- [ ] Check that the explanations are easy to find and read on a phone without crowding the forecast.

### Let the user rub Sunny and make the reaction cuter

- [x] Add a back-and-forth rub interaction while retaining the tap-to-hop action.
- [x] Recognize shorter horizontal and diagonal strokes; ignore small finger jitter and ordinary vertical swipes.
- [x] Make Sunny follow each stroke with a soft lean, happy curved eyes, a temporary blush, and a warm glow.
- [x] Add two floating hearts and a smile that lingers after release.
- [x] Respect Reduce Motion and stop the reaction when the app or screen becomes inactive. Rubbing does not award XP.
- [ ] Test short strokes, repeated rubs, cancellation, multiple fingers, and switching tabs on a physical phone.
- [ ] Verify that taps and normal page scrolling still feel natural, and ask for feedback on the reaction's cuteness.

### Support different time zones

- [x] Add a saved selector for location time, device time, UTC, and named time zones.
- [x] Apply the selected zone to weather, daylight, planning, and photo-report times without changing the forecast location.
- [x] Cover daylight-saving changes, half-hour offsets, and date rollover in automated tests.
- [ ] Verify the selection survives an app restart and remains consistent across screens. Daily rewards should continue to use the device calendar.

### Give more specific outdoor-planning information

- [x] Offer Best weather and Soonest ranking.
- [x] Show suggested departure and return times, plus the latest start that fits the selected duration.
- [x] Explain matches using the chosen activity's temperature, wind, and precipitation criteria.
- [x] Show the remaining daylight near the available sunset and retain weather-dependent packing advice.
- [x] Explain that suggested outings fit forecast periods rather than minute-by-minute predictions.
- [ ] Check the full flow on a phone with different activities, durations, time zones, cold weather, and missing or stale data.

## Design requirements

- Keep the cream, cobalt, and gold palette and bold poster-style titles.
- Keep all existing features and useful text.
- Make Sunny prominent below the weather summary. Use a bold, larger location heading that remains smaller than the left-aligned temperature, and place the condition and feels-like reading in the weather panel’s bottom-right corner.
- Fit long location names to the available width without overlaps.
- Use small rounded corners (8–12) for text boxes and controls. Keep only the weather panel’s bottom-left corner rounded, along with Sunny’s illustration and circular weather badges.
- Keep artwork edge-to-edge. Use consistent 20-point page margins and panel padding, aligned headings and values, and wrapping controls on small screens.
- Make the lower pages softer with warm cream and pale blue panels, subtle borders, and clean titles without hard offset shadows. Keep the weather artwork and cream navigation.
- Remove the OUTSIDE masthead on Today. Extend the weather artwork to the very top, keeping the lower page and navigation cream.
- Use at most two font families: the system body font and the condensed poster font. Keep body text at least 16.
- Avoid decorative emojis, numbered tips such as “01”, and unnecessary rules around the outdoor-time link.
- Keep animations expressive, respect Reduce Motion, and stop them when the screen or app is inactive.

## 1. Finish Sunny and the home screen

- [ ] Review the latest figure on an actual phone before another visual redesign.
- [ ] Check the drawing order: cape behind the body, shoes below the outfit, rays behind the head, face above shading, and hat above the head.
- [ ] Inspect the waving hand and accessories during head turns, hops, and repeated taps.
- [ ] Confirm Sunny fills the available space without touching the temperature, location, or condition text.
- [ ] Check narrow phones, larger phones, landscape orientation, and larger system text.
- [ ] Review levels 1–6 and later accent colours; preserve XP earned after the requested reset and unlock accessories through normal progression.
- [ ] Verify Reduce Motion, background/resume, and repeated tab switching.

Done when the figure looks intentional in every pose, remains fully visible, and its size works alongside the weather information.

Primary files: `src/components/focus-sun.tsx`, `src/components/weather-home.tsx`, `src/components/outside-masthead.tsx`.

## 2. Check layout consistency across pages

- [ ] Check title size, text alignment, spacing, and navigation selection on all five tabs.
- [ ] Confirm there are no unintended side gutters or horizontal scrolling.
- [ ] Check expanded disclosures, profile editing, and the keyboard on small screens.
- [ ] Check readable text contrast against every weather background.
- [ ] Keep camera, search, refresh, and navigation controls easy to tap.

Done when the pages feel consistent and no text or control is clipped or obscured.

Primary files: `src/components/weather-home.tsx`, `src/components/weather-backdrop.tsx`, `src/components/disclosure.tsx`, `src/app/(authenticated)/(tabs)/`.

## 3. Verify weather and planning

- [ ] Test location permission granted, denied, unavailable, and retried.
- [ ] Test city changes and long city names.
- [ ] Check clear, cloudy, rainy, snowy, misty, stormy, nighttime, and unavailable-weather scenery.
- [ ] Confirm stale data and failed refreshes are clearly explained.
- [ ] Verify planner results below 5°C, in rain, at night, and when forecast data is incomplete.
- [ ] Check that activity and duration changes update the suggested windows and forecast links.

Done when suggestions reflect the selected place, activity, duration, and available forecast.

Primary files: `src/components/weather-provider.tsx`, `src/components/outdoor-planner.tsx`, `src/hooks/use-device-location.ts`, `src/lib/weather.ts`.

## 4. Verify accounts and daily activities

- [ ] Test login, signup, failed login, session restoration after restart, and sign-out.
- [ ] Test Google sign-in, cancellation, and return to the app using the configured callback URLs.
- [ ] Verify display-name loading and saving against the live Supabase table/function.
- [ ] Confirm RLS prevents one account from reading or changing another account's profile.
- [ ] Test sky recognition with sky, non-sky, and uncertain photos; check camera denial and server errors.
- [ ] Confirm daily rewards cannot be collected repeatedly and progress survives restart.
- [ ] Check switching accounts on a shared device; document the intended ownership of locally stored progress before changing its storage model.

Done when these flows succeed or show a clear, recoverable message. Database policy configuration and native OAuth still require live integration checks.

Primary files: `src/components/auth-provider.tsx`, `src/components/profile-name-editor.tsx`, `src/components/progress-provider.tsx`, `src/utils/supabase.ts`, `src/app/auth/callback.tsx`, `src/app/(authenticated)/camera.tsx`.

## 5. Validation and handoff

- [ ] Run `npx tsc --noEmit` and `npm run lint` after implementation changes.
- [ ] Run the relevant regression scripts in `scripts/` when changing authentication, location, planning, profile saving, or sky recognition.
- [ ] Export iOS, Android, and web when changing shared components or dependencies.
- [ ] Review the final layout and animations on a phone; compilation alone does not verify them.
- [ ] Update README sections that still describe the old break timer, intro, palette, and character design.
- [ ] Record remaining device or service limitations without marking them as verified.

## Scope boundaries

This plan records follow-up work; creating it does not execute the unchecked items. Keep the existing authentication scheme, database data, and user progress intact. Account syncing for Sunny is implemented with a Supabase migration and regression tests. On 10 December 2026, the migration was applied to the connected project, table/function access restrictions were verified, and the signed-in web app confirmed account saving. The home and Sunny screens were visually checked at 393 × 852 in Chrome. Lint, type checking, 65 regression tests, and iOS/Android/web exports passed. Physical-device checks remain outstanding; new features and app hosting remain separate decisions.
