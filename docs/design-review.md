# Outside design review

14 December 2026 · Mobile web preview at 393 × 852

**Implemented on 14 December.** Forecast now follows the sketch on the right. Today groups the readings above Sunny, Plan leads with the outing time and Sunny puts the camera under the level bar. Profile uses the same progress display. The camera report puts the photo and journal action first, and the sign-in screen groups each label with its field.

## Original review

**Start with the order of information on Forecast.** Forecast opened with a walk from 13:00 to 16:00 and a 0% chance of rain. The next card jumped back to 07:00–10:00 and showed 100%. Both readings made sense once I checked the times. At a glance, the screen seemed to disagree with itself.

Sunny, the cream background and the bold blue type give Outside its character. I’d keep all three and test one change first.

## 1. Put the timeline first

![Two sketches of Forecast. The current order leads with an afternoon walk. The proposal shows morning rain and the drier afternoon together above a shorter walk suggestion.](forecast-comparison.svg)

*Both sketches use the same sample weather. The left shows the original order and the right shows the approved layout.*

At phone size, the timeline sits below the first screen. Put **Next 12 hours** directly under the city, with the update time and time zone sharing a line when they fit. Show the selected period immediately below the timeline. Keep the gold walk suggestion as a single tappable row, with the full outing choices on Plan.

Show the date once above the cards and mark the change of day at midnight. Rename **Next forecast** to **Back to first period** because it returns to the start of the row.

## 2. Make the rain percentages easier to trust

The preview showed a **100%** chance for one morning period and a **33%** daily peak in the weekly table. The short forecast used OpenWeatherMap and the weekly table used Open-Meteo. Move the source names next to the figures and say what each measures. When the short forecast switches to MET Norway, label the chart “Rain per period (mm)”.

## 3. Keep related details together

| Screen | Where the eye has to travel | What I’d try |
| --- | --- | --- |
| Today | The temperature is at the top left. The condition and feels-like reading sit below Sunny on the right. | Put “Overcast · Feels like 5°C” under the temperature, aligned with the city. Keep Sunny centred below. |
| Plan | A 30-minute walk gets a large 08:40–09:41 weather window and a smaller 08:45–09:15 outing time. | Lead with “Walk 08:45–09:15” and put the wider window under “Why this time”. |
| Sunny | The photo action follows progress, streak, wardrobe and achievements. | Move “Photograph the sky” below the level bar so the next way to earn XP is easy to find. |

## A quick test with your teacher

Show the current layout for five seconds. Ask **“Would you bring an umbrella at 09:00? When would you go for a drier walk?”** Watch which number they point to first. Then show the alternative and ask what became easier or harder to find.

## Changes carried over from the earlier layout

Forecast cards scroll to both screen edges. Tapping a partly visible card brings it fully into view. The bottom bar now names all five tabs — Today, Forecast, Plan, Sunny and Profile.
