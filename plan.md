# Outside project plan

Updated 14 December 2026 · [Setup and integrations](README.md) · [Design review](docs/design-review.md)

## Release goal

Help someone answer “When should I go outside?” in a few seconds. Keep the five tabs and give Sunny a supporting role in building a daily habit.

**Recommendation** — Keep the current feature set for the first release. Prioritise testing on the iPhone 16, protecting saved data and verifying the signed iOS build. The widget and reminder delivery still need real-device checks.

## What works in the app

| Screen | Implemented |
| --- | --- |
| Today | Current conditions, feels-like temperature, wind, precipitation, clothing advice and a suggested time outside. Change city supports search, favourites and returning to automatic location. |
| Forecast | Interactive 12-hour chart, overnight date labels, forecast explanations, source and freshness details, daylight times and a seven-day view with conditions, peak precipitation chance, lows and highs. |
| Plan | Walks, cycling and errands. Choose duration and rank by Best weather or Soonest. See departure, return, latest start, daylight margin, reasons, packing advice and the matching forecast. |
| Sunny | Tap to hop or rub to see Sunny lean, smile, blush and show two hearts. Choose unlocked accessories, take a sky photo, browse the journal, start an outdoor break, play the quiz or complete an evening reflection. |
| Profile | Display-name editing, account details, level, XP, sync status, opt-in walk reminders and sign-out. Email/password and Google sign-in are implemented. |

Today and Sunny share weather scenery and gradual sunrise and sunset colours. Sunny wears sunglasses in bright daylight, a scarf in the cold or a raincoat in wet weather. Automatic outfits can be turned off in the wardrobe.

The selected time zone applies to weather, daylight, planning and photo reports. Options include location time, device time, UTC and named zones. Weekly dates and widget times follow the selected city. Rewards, streaks and journal capture times use the device calendar.

## Progress and saved data

| Activity | XP | When it counts |
| --- | ---: | --- |
| Verified sky photo | 40 | First verified capture each day |
| Sky quiz | 20 | First correct answer each day |
| Outdoor break | 30 | Each completed 5, 10 or 20-minute timer |
| Evening reflection | 30 | Once a day from 18:00 device time |

- **Levels** — Sunny gains a level every 60 XP. Levels 2–6 unlock rosy cheeks, shoes, an explorer hat, a cape and a striped outfit. Later levels change the accent colour. Preserve progress earned since the one-time November reset.
- **Streaks** — A verified sky photo or completed outdoor break counts once per day. Three consecutive days unlock a gold pin. Achievements also cover a week outside, first snow, a verified photo before 08:00 and ten verified photos.
- **Supabase** — XP and daily reward history sync by account. The app caches progress and queues unsent rewards locally. Keep the existing authentication scheme, account isolation and reward rules.
- **On this device** — Favourites, wardrobe choices, streaks, achievements, reminder settings and journal entries are stored separately by account. Clearing app or browser data can remove them.
- **Camera** — The app sends a photo to the server for sky verification. Saving a copy in the journal is optional. Each entry includes the selected city, capture time and available weather report. Removing the entry leaves earned rewards intact.

## Verification so far

- [x] Applied the [Sunny progress migration](supabase/migrations/202612100001_sunny_progress.sql) on 10 December and checked access restrictions and signed-in saving.
- [x] Before the 14 December redesign, confirmed on iPhone 16 in Expo Go that Home clouds clear the weather text and that Change city and bottom navigation remain visible.
- [x] On the same phone, confirmed that photo XP survives reopening and a second photo does not award the daily XP again.
- [x] Checked larger text on the five tabs and Camera before the latest feature additions. Repeat this check for the new controls.
- [x] Reviewed the weekly columns at 393 × 852 in Chrome. Verified the wardrobe switch states in rendered web markup.
- [x] Checked the five redesigned tabs in a 393 × 852 Chrome preview. Opened an overnight period, followed a walk suggestion, returned to the first period and opened tomorrow’s outing from Plan.
- [x] Passed lint, TypeScript, 108 tests and 20 Expo Doctor checks. Exported iOS, Android and web. The iOS widget bundle and layout registry were checked separately before the redesign.

## Before the first release

### 1. Test the new flows on iPhone 16

- [ ] Recheck the new layouts in Expo Go at normal and larger text sizes. Check Today’s clouds, swipe to the last forecast period, open the sky camera and check the labels above the home indicator.
- [ ] Save two cities, switch between them, restart the app and return to current location. Check long names and denied location permission.
- [ ] Compare the hourly and weekly views across midnight. Check that local dates, precipitation probability, amounts, missing data and stale reports are easy to understand. Simulate a weekly service failure and verify that Today still loads.
- [ ] Change time zones, restart and verify the selection across screens. Test each activity, duration and ranking in Plan with cold, rainy, dark or incomplete forecasts.
- [ ] Save a verified photo, restart, open the journal and remove the entry. Try camera denial, an uncertain image and a failed verification request. Check that retrying preserves the photo.
- [ ] Complete a break, verify a photo on the same day and check that the streak increases once. Confirm that the best streak and pin survive a missed day.
- [ ] Switch accounts and verify that XP, pending rewards, favourites, wardrobe choices and journal photos stay with the correct account. Test offline earning and reconnection.
- [ ] Check the new panels with larger text, a small screen and the keyboard open. Test gestures, scrolling, Reduce Motion, backgrounding and tab changes. Check that hats, rays, hands, shoes, cape and outfits stay aligned during movement.

### 2. Verify notifications, sign-in and the signed build

- [ ] In Profile, enable walk reminders on a phone. Check permission denial, delivery, disabling reminders, sign-out and city changes. A refresh should schedule at most one suitable daylight walk after rain within six hours. The app does not continuously fetch weather while closed.
- [ ] Verify signup, failed login, session restore, sign-out, Google sign-in and cancellation using the installed app’s callback. Check display-name saving and profile access with two accounts.
- [ ] Confirm the Apple team can provision `be.tibovermeersch.outside`, its widget extension and `group.be.tibovermeersch.outside`. The widget needs a signed native build and cannot run in Expo Go.
- [ ] Add both widget sizes to an iPhone. Check the city, temperature, observation or forecast time, updates after switching cities, missing periods, expiry after six hours and clearing on sign-out.
- [ ] Before distribution, deploy the five API routes, configure the Expo Router server origin and verify weather, city search, location lookup, weekly data and sky verification outside the local network. Keep service secrets on the server.
- [ ] Review the three remaining moderate npm audit findings in the Expo fingerprint dependency chain. Recheck for a compatible fix before release. Avoid a forced downgrade to SDK 52.

### 3. Keep the design consistent

- Preserve the cream, cobalt and gold palette, condensed poster headings, system body text and labelled navigation tabs.
- Keep Today edge to edge. Align the city, temperature, conditions and feels-like reading on the left above Sunny and the clouds.
- Lead Forecast with the 12-hour timeline. Put details for the selected period underneath, label each forecast source and keep the walk suggestion compact.
- Lead Plan with the outing time. Keep the full weather window in **Why this time**.
- Share the level bar between Sunny and Profile. Put **Photograph the sky** directly below the bar on Sunny.
- Use 20-point page margins and panel padding, modest corner radii, subtle borders and wrapping controls. Avoid decorative emojis, numbered filler and heavy shadows.
- Check contrast across clear, cloudy, rainy, snowy, misty, stormy, nighttime and unavailable conditions. Keep animations responsive to Reduce Motion and pause them on inactive screens.

### 4. Repeat checks after changes

Run `npm run lint`, `npx tsc --noEmit` and the relevant tests in `scripts/`. Follow the [README](README.md) for database test setup. Repeat Expo Doctor and platform exports after shared UI or dependency changes. Record which checks ran on a phone. Commit and push each focused change separately.

## After the first release

Start with a small pilot. Ask a few people to find a dry half-hour walk, save a favourite and reopen a journal photo without help. Fix the points where they hesitate before adding more features.

- If people miss their planned outing, add a reminder for the exact walk they selected in Plan.
- If people change phones or want a backup, offer journal export first. Keep any future cloud photo backup opt-in and explain deletion and storage controls.
