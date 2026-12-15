# Working on Outside

@AGENTS.md

Outside helps people decide when to go outside in a few seconds. Keep weather and the suggested outing easy to find. Sunny is a companion who rewards time outdoors.

## Start each session

1. Read the user's latest request. Reply in their language. Keep app copy, code, documentation and Git messages in English.
2. Check `git status --short --branch`, `git remote -v` and `git log -12 --oneline`. Preserve existing local work. Check what is already implemented before editing.
3. Read [plan.md](plan.md) for priorities, [README.md](README.md) for setup and [the approved design review](docs/design-review.md) for layout decisions. The review includes older screenshots and proposals. Check the current screens and recent commits if the documents disagree.
4. If asked to continue without a specific task, start with the first unchecked release item in the plan. Verify it and fix concrete issues within scope. Leave device-only checks open until someone actually runs them.

## Preserve the design

The primary test device is an iPhone 16 running Expo Go. Keep the five labelled tabs, cream backgrounds, cobalt controls, golden accents, bold poster headings and Sunny's expressive artwork. Reuse the spacing in `src/constants/surfaces.ts`, including 20-point page margins. Avoid generic filler, decorative emojis, heavy shadows and unnecessary panels.

- **Today** — Keep the weather scene edge to edge, the city and readings left aligned, clouds below the text and **Change city** easy to spot. The yellow outing suggestion sits directly below wind and precipitation. The **Heading out** heading and **What to wear** dropdown were deliberately removed.
- **Forecast** — Lead with the 12-hour timeline. Let it scroll to both edges and bring the tapped period fully into view. Keep the selected period, date, data source and weekly rain probabilities clear.
- **Plan** — Lead with departure and return times. Keep the wider weather window under **Why this time**. Preserve activity symbols, the quarter, half and full clock faces for 15, 30 and 60 minutes, and readable labels for every choice.
- **Sunny** — Extend the sky behind the title and status bar as on Today. Keep the title inside the safe area, clouds below it and the camera action directly below the level bar.
- **Profile** — Share Sunny's progress display. Keep account settings, sync status and reminder controls easy to reach.

For layout changes, inspect the actual screens. Check the **Antwerp time** selector open and closed on Today, Forecast and Plan. Test long city names, larger text, narrow screens, the Dynamic Island and the home indicator. Include Camera and sign-in when shared UI changes. Distinguish a browser preview from a physical device test.

## Protect existing behaviour

- Check `package.json` and the matching Expo docs as described in `AGENTS.md`. Keep Expo Go compatibility in mind. The iOS widget needs a signed build.
- Start with `src/components/weather-home.tsx`, `weather-backdrop.tsx`, `time-zone-selector.tsx` and `outdoor-planner.tsx` for the shared weather screens. Routes live in `src/app/`.
- Preserve Supabase account isolation, XP history, offline rewards and daily duplicate protection. The Sunny progress migration has already been applied. Use the temporary database described in the README for tests. Keep journal photos and preferences separate by account.
- Apply the selected time zone to weather and outing times. Rewards and streaks follow the device calendar.

## Finish each change

1. Run `npm run lint`, `npx tsc --noEmit`, relevant tests in `scripts/` and `git diff --check`. See the README for PGlite setup. For shared UI or dependency changes, repeat Expo Doctor and platform exports as described in the plan.
2. Review and stage only the intended files. Never commit secrets, local environment files or unrelated edits.
3. Make one commit per small, complete change. Write a plain English title describing what changed and a short body explaining why. For example, **Keep Sunny's title below the Dynamic Island**.
4. After checks pass, push each commit immediately to the current branch on `origin` (`VermTibo/Outside`) using the Git CLI. The user has authorised this workflow. Never force-push or rewrite history without a separate explicit request.
5. Verify the push. Report the result, commit links, tests run and any remaining checks or blockers. Keep `plan.md` current when features or verified release steps change.
