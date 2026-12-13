# Outside

A weather app with forecasts, outdoor planning, and Sunny, a companion who levels up as you spend time outside. Built with Expo Router and Supabase.

## Development

```sh
npm install
cp .env.example .env.local
npm start
```

Fill in the environment values before starting. Never commit `.env.local`.

```sh
npm run lint
npx tsc --noEmit
node --test scripts/test-progress-sync.cjs scripts/test-progression.cjs
```

## Using Outside

- Open **Change city** to save the selected place, switch to a favourite or remove it. Returning to **Use my current location** resumes location updates.
- **Today** and **Sunny** share the selected city's sunrise and sunset colours. Sunny puts on a raincoat, sunglasses or a scarf according to the conditions. Open **Sunny’s wardrobe** to disable automatic outfits or hide unlocked pieces.
- **Forecast** shows seven local dates from [Open-Meteo](https://open-meteo.com/en/docs). The percentage is the highest precipitation probability for that day. A dash means the provider has no probability. The server rounds coordinates to two decimals for this request. The weekly and hourly forecasts come from separate providers and can differ.
- In **Sunny**, verify a sky photo or finish an outdoor break on consecutive device-local dates to build a streak. A three-day streak earns a gold pin. **Achievements** also tracks snow, early photos, ten photos and a week outside.
- Choose **Save to journal** after verification to keep a photo with its capture time, selected city and report. Open **Sky photo journal** under Sunny to browse or delete saved entries. Removing a journal entry leaves earned XP and achievements intact.
- In **Profile**, enable walk reminders to schedule a local notification for the first suitable daylight walk after rain within six hours. Opening or refreshing Outside updates the schedule. Outside checks for new forecasts while the app is active.

XP and levels sync through Supabase. Favourites, outfit choices, streaks, achievements, reminders and journal photos stay on this device for the signed-in account. Clearing app or site data can remove them. Camera verification still sends the photo to the app server even when you leave it out of the journal.

## iPhone widget

[Expo Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/) requires a native build. Expo Go skips the widget. The app uses `be.tibovermeersch.outside` and the generated app group `group.be.tibovermeersch.outside`. Confirm that the Apple team can provision the app, group and widget extension before signing. Keep the Expo Router server origin configured for standalone builds.

After installing the signed build, sign in, load a city and add **Outside with Sunny** in the iPhone widget gallery. The small and medium sizes show observations or labelled forecasts in city time. Each refresh supplies up to six hours of readings. Gaps and expired readings prompt an app refresh. Sign-out clears the widget.

## OUTSIDE integrations

Copy `.env.example` to `.env.local`, set `OPENWEATHER_API_KEY`, and restart `npx expo start`. The app tries OpenWeatherMap for current observations, three-hour forecasts and city search. While its key is awaiting activation or the service is unavailable, it uses MET Norway forecasts and Photon city search. The interface names the active provider and shows precipitation amounts when probabilities are unavailable. MET forecasts are cached for at least three hours. Sunrise-Sunset.org supplies local sun times without a key.

Sky recognition uses the open-source CLIP model through Transformers.js on the Node app server. It requires no recognition API account or per-photo fee. The first request downloads quantized weights to `.cache/sky-model`, which Git ignores. Photos are sent to the app server for inference and held in memory. The classifier compares sky scenes against tables, interiors, people, objects, screens and landscapes. Uncertain photos prompt a retake. Recognition is probabilistic.

Run the production server on Node with the project's npm dependencies installed and a writable model cache. For a native production build, deploy the Expo server routes and set the Expo Router plugin's `origin` to that server URL. Local development uses the Expo development server. Keep the OpenWeatherMap key in server environment variables. `.env.local` is ignored by Git.

Sunny starts at level 0 with 0 XP and gains a level every 60 XP. The owner-requested reset on 30 November 2026 migrates older saved progress to 0 XP once, removes the automatic accessory grant, and preserves daily reward history. New XP persists normally after this migration and syncs to the signed-in Supabase account. The first accepted sky photo each local day earns 40 XP, the daily sky quiz earns 20 XP, every completed break earns 30 XP, and an evening reflection earns 30 XP once daily after 18:00 local time. Evening reflections pair a sky colour with a short memory. Reflection text is cleared on completion, and only the XP and reward date are saved. Breaks can last 5, 10 or 20 minutes. The photo and quiz together earn the 60 XP needed for level 1. Supabase stores XP and daily rewards by account. AsyncStorage keeps an account-specific offline cache and reward queue.

Sunny floats and waves, with a bounce when levels change. Each level changes his colour. Level 2 adds rosy cheeks, level 3 shoes, level 4 a hat, level 5 a cape and level 6 stripes. Animation respects reduced-motion settings and pauses when the screen or app is inactive. Break timers complete while the app is open or when returning from the background. Closing the app ends an unfinished timer.

Integration references are available in the [OpenWeatherMap documentation](https://openweathermap.org/api), [MET Norway documentation](https://api.met.no/weatherapi/locationforecast/2.0/documentation), [Sunrise-Sunset documentation](https://sunrise-sunset.org/api), [CLIP model card](https://huggingface.co/Xenova/clip-vit-base-patch32), and [Expo API routes documentation](https://docs.expo.dev/router/web/api-routes/).

The app opens with a 3.6-second animated intro while saved progress loads. Screens use cream surfaces, cobalt headings and a restrained gold accent. Home clouds sit below the status bar; Sunny scales with screen height to leave room for the conditions. Shared gutters and bounded content widths keep phone and tablet layouts aligned.

## Supabase

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` in `.env.local`, then restart Expo. Import the shared client with `import { supabase } from '@/utils/supabase'`. Native authentication sessions use AsyncStorage; token refresh follows app foreground/background state. Web uses browser storage, while server rendering disables session persistence and refresh.

Email/password sign-in and sign-up are available on `/login`. The app restores saved sessions at startup and protects the weather tabs and camera while logged out. Sign out ends the session on this device. If email confirmation is enabled in Supabase, users confirm through their inbox before logging in. Sunny progress syncs to the signed-in account; see the setup below. The supplied `todos` example can be queried with `await supabase.from('todos').select('id, name')` once that table and its read policy are available. Keep database access policies configured in Supabase; the publishable key is intentionally public.

### Google login

The login page uses `expo-auth-session` to build its return URL and `expo-web-browser` to open Google through Supabase. `/auth/callback` handles redirects, sets the session from access and refresh tokens, and returns to the app. Web popups return the result to the opener. Email/password login remains available.

Enable Google in Supabase Authentication providers and configure the Google OAuth client. Google Cloud's authorized redirect URI is `https://lkcqamkirydidjqjazui.supabase.co/auth/v1/callback`. In Supabase URL Configuration, allow `myapp://auth/callback` for an installed development/production app and `http://localhost:8081/auth/callback` for local web. `makeRedirectUri` generates the running environment's return URL; other ports/hosts need their own allowlist entries. Use a development build for native Google OAuth testing. No scheme change was made to `app.json`.


## Forecast, time zones, and Sunny interactions

Forecast includes explanations of precipitation probability versus period totals, missing data, chart height, and forecast freshness. The time-zone disclosure on Today, Forecast, and Plan supports location time, device time, UTC, and named IANA zones. It persists the selection locally and changes displayed weather, daylight, planner, and photo-report times without changing the forecast location or device-based daily rewards. Named zones handle daylight-saving changes; provider UTC offsets remain fixed offsets.

The planner offers Best weather or Soonest ranking, a suggested departure and return, a latest start that fits the selected duration, activity-specific matching reasons, and a daylight margin when the selected outing is near the available sunset. These are suggested times within forecast periods, not minute-level weather predictions.

Rub Sunny gently back and forth, horizontally or diagonally, to make him lean into each stroke. A short return stroke brings happy curved eyes, a temporary blush, a warm glow, and two floating hearts; his smile lingers briefly after release. Tapping still triggers his hop. Vertical swipes are left for page scrolling, and reduced motion uses a static smile instead of the animated response. Rubbing does not award XP.

Run `node --test scripts/test-weather-feedback.cjs scripts/test-outdoor-planner.cjs` for time-zone conversions (including DST and date rollover), rub recognition, forecast explanation, and planning regressions. Verify touch gestures and scroll behavior on a physical phone as well.


## Sunny account progress

The migration `supabase/migrations/202612100001_sunny_progress.sql` was applied to the connected Supabase project on 10 December 2026. Both progress tables have row-level security enabled, direct inserts are denied, and anonymous users cannot execute `sync_my_progress`. The signed-in web app confirmed “Saved to your account.”

For a new database, apply this migration once in the SQL Editor or through your migration workflow. It creates `outside_progress`, an internal reward ledger, and `sync_my_progress`. The migration is transactional. It does not modify profiles, authentication settings, or existing user records.

- XP and the generated level belong to `auth.uid()`. Users can read their own progress; only the authenticated RPC writes it. No service-role key belongs in the app.
- The server assigns 40 XP for a photo, 20 for a quiz, and 30 for a reflection or break. A unique daily reward key prevents duplicate daily rewards across devices; event IDs make retries safe. Separate completed breaks each count.
- The app saves pending events locally, retries on foregrounding and every minute while active, and offers a Retry control. Server confirmation reconciles the displayed total. Signing out aborts the request; an expected-account check prevents an old queue from reaching another account.
- Existing device progress is claimed by the first account using that device after this update. The original save remains intact. Its baseline is imported once per account using the higher of the existing cloud total and old local total, never by adding the same baseline again. Other accounts use separate caches.
- Reward days retain the existing device-calendar convention (zero-based months in internal keys). The display time-zone setting does not affect rewards. The server checks event timestamps and the recorded device offset, including evening availability.
- This is personal companion progress, not an anti-cheat system: activity completion, device offsets, and the one-time legacy baseline are client-reported. Photo data, reflection text, and location are not uploaded by progress syncing.

Database tests run against temporary PostgreSQL via PGlite, independently of live users:

```sh
npm install --prefix /tmp/outside-db-check --no-package-lock @electric-sql/pglite
PGLITE_PATH=/tmp/outside-db-check/node_modules/@electric-sql/pglite node --test scripts/test-progress-database.cjs
```

Tests cover account isolation, denied anonymous/direct writes, legacy import, duplicate daily rewards, retry idempotency, invalid-batch rollback, offline queues, and late responses after sign-out.
