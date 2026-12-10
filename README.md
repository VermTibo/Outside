# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## OUTSIDE integrations

Copy `.env.example` to `.env.local`, set `OPENWEATHER_API_KEY`, and restart `npx expo start`. The app tries OpenWeatherMap for current observations, three-hour forecasts and city search. While its key is awaiting activation or the service is unavailable, it uses MET Norway forecasts and Photon city search. The interface names the active provider and shows precipitation amounts when probabilities are unavailable. MET forecasts are cached for at least three hours. Sunrise-Sunset.org supplies local sun times without a key.

Sky recognition uses the open-source CLIP model through Transformers.js on the Node app server. It requires no recognition API account or per-photo fee. The first request downloads quantized weights to `.cache/sky-model`, which Git ignores. Photos are sent to the app server for inference and held in memory. The classifier compares sky scenes against tables, interiors, people, objects, screens and landscapes. Uncertain photos prompt a retake. Recognition is probabilistic.

Run the production server on Node with the project's npm dependencies installed and a writable model cache. For a native production build, deploy the Expo server routes and set the Expo Router plugin's `origin` to that server URL. Local development uses the Expo development server. Keep the OpenWeatherMap key in server environment variables. `.env.local` is ignored by Git.

Sunny starts at level 0 with 0 XP and gains a level every 60 XP. The owner-requested reset on 30 November 2026 migrates older saved progress to 0 XP once, removes the automatic accessory grant, and preserves daily reward history. New XP persists normally after this migration. The first accepted sky photo each local day earns 40 XP, the daily sky quiz earns 20 XP, every completed break earns 30 XP, and an evening reflection earns 30 XP once daily after 18:00 local time. Evening reflections pair a sky colour with a short memory. Reflection text is cleared on completion, and only the XP and reward date are saved. Breaks can last 5, 10 or 20 minutes. The photo and quiz together earn the 60 XP needed for level 1. AsyncStorage persists XP and daily rewards on the device, including progress from earlier versions.

Sunny floats and waves, with a bounce when levels change. Each level changes his colour. Level 2 adds rosy cheeks, level 3 shoes, level 4 a hat, level 5 a cape and level 6 stripes. Animation respects reduced-motion settings and pauses when the screen or app is inactive. Break timers complete while the app is open or when returning from the background. Closing the app ends an unfinished timer.

Integration references are available in the [OpenWeatherMap documentation](https://openweathermap.org/api), [MET Norway documentation](https://api.met.no/weatherapi/locationforecast/2.0/documentation), [Sunrise-Sunset documentation](https://sunrise-sunset.org/api), [CLIP model card](https://huggingface.co/Xenova/clip-vit-base-patch32), and [Expo API routes documentation](https://docs.expo.dev/router/web/api-routes/).

The app opens with a 3.6-second animated intro while saved progress loads. Home-screen cards use a warm yellow, coral, mint and plum palette with subtle raised edges and pressed button feedback.

## Supabase

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` in `.env.local`, then restart Expo. Import the shared client with `import { supabase } from '@/utils/supabase'`. Native authentication sessions use AsyncStorage; token refresh follows app foreground/background state. Web uses browser storage, while server rendering disables session persistence and refresh.

Email/password sign-in and sign-up are available on `/login`. The app restores saved sessions at startup and protects the weather tabs and camera while logged out. Sign out ends the session on this device. If email confirmation is enabled in Supabase, users confirm through their inbox before logging in. Sunny progress remains in local AsyncStorage and is not synced to a database. The supplied `todos` example can be queried with `await supabase.from('todos').select('id, name')` once that table and its read policy are available. Keep database access policies configured in Supabase; the publishable key is intentionally public.

### Google login

The login page uses `expo-auth-session` to build its return URL and `expo-web-browser` to open Google through Supabase. `/auth/callback` handles redirects, sets the session from access and refresh tokens, and returns to the app. Web popups return the result to the opener. Email/password login remains available.

Enable Google in Supabase Authentication providers and configure the Google OAuth client. Google Cloud's authorized redirect URI is `https://lkcqamkirydidjqjazui.supabase.co/auth/v1/callback`. In Supabase URL Configuration, allow `myapp://auth/callback` for an installed development/production app and `http://localhost:8081/auth/callback` for local web. `makeRedirectUri` generates the running environment's return URL; other ports/hosts need their own allowlist entries. Use a development build for native Google OAuth testing. No scheme change was made to `app.json`.


## Forecast, time zones, and Sunny interactions

Forecast includes explanations of precipitation probability versus period totals, missing data, chart height, and forecast freshness. The time-zone disclosure on Today, Forecast, and Plan supports location time, device time, UTC, and named IANA zones. It persists the selection locally and changes displayed weather, daylight, planner, and photo-report times without changing the forecast location or device-based daily rewards. Named zones handle daylight-saving changes; provider UTC offsets remain fixed offsets.

The planner offers Best weather or Soonest ranking, a suggested departure and return, a latest start that fits the selected duration, activity-specific matching reasons, and a daylight margin when the selected outing is near the available sunset. These are suggested times within forecast periods, not minute-level weather predictions.

Rub Sunny gently back and forth, horizontally or diagonally, to make him lean into each stroke. A short return stroke brings happy curved eyes, a temporary blush, a warm glow, and two floating hearts; his smile lingers briefly after release. Tapping still triggers his hop. Vertical swipes are left for page scrolling, and reduced motion uses a static smile instead of the animated response. Rubbing does not award XP.

Run `node --test scripts/test-weather-feedback.cjs scripts/test-outdoor-planner.cjs` for time-zone conversions (including DST and date rollover), rub recognition, forecast explanation, and planning regressions. Verify touch gestures and scroll behavior on a physical phone as well.
