# Hayya: Ghaf Tree & Wildlife Companions, QA report

Date: 14 December 2026. Build: Next.js production build (`npm run build` + `npm run start` on port 3001), tested in Chrome through the Claude in Chrome extension.

## Automated checks

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Pass, 0 errors |
| `npm run lint` | Pass, 0 errors, 0 warnings |
| `npm run build` | Pass, 26 routes (new: `/ghaf`, `/ghaf/companion`) |
| Route smoke test (curl) | All 20 app routes, assets and `/ghaf?date=…` return 200. `/nope` returns 404 |
| Console | No errors on `/ghaf`, `/`, `/profile`, `/play`, `/admin` during testing |

Playwright was not added. It would be a new dependency, and the brief asks to avoid unnecessary ones. Browser testing was done by hand in Chrome.

## Brief test list

| # | Test | Result | How it was checked |
|---|---|---|---|
| 1 | Ghaf page loads | Pass | `/ghaf` renders the scene, today strip, archive and memories |
| 2 | Leaf animation | Pass | The leaf drifts down from the canopy for about 7.5 s and lands in front of the trunk (screenshots taken after landing) |
| 3 | Click the leaf | Pass | Opens the story dialog; first open gives the *First Leaf* stamp, +15 XP and the "Catch today's falling leaf" quest (+30 XP) |
| 4 | Read the story | Pass | EN and AR title, EN body, AR summary, category (EN/AR), photo and caption, location, why it matters, facts, related Hayya places/events, sources |
| 5 | Archive | Pass | 14 leaves fallen on 14 Dec (1–14 Dec), "12 still on the tree", newest first, Read/New state |
| 6 | Category filter | Pass | "Sea and Fishing" showed only the dugong story; memories filter the same way |
| 7 | Controlled date change | Pass | `/ghaf?date=2026-12-15` shows *Barjeel* and the *Arabian red fox* (14 Dec shows *Mangroves* and the *Sand cat*), with a QA banner. 15 leaves fallen |
| 8 | Visitor selection | Pass | Date-based; different animal on 14 vs 15 Dec, same logic for every user |
| 9 | Click the visitor | Pass | Dialog with EN/AR name, scientific name, fact, habitat, diet, IUCN status and UAE link; logged as "met"; progresses the "Discover three species" quest |
| 10 | Choose a companion | Pass | Chose the saker falcon; saved per demo user |
| 11 | Change the companion | Pass | Picking another species shows a "Switch to…" button; unlocked items are kept |
| 12 | Customise | Pass | Applied the *Ghaf leaf* charm; locked items show the rule and progress (e.g. "Read 3 Ghaf stories (1/3)") |
| 13 | Persists on refresh | Pass | Companion, reads, visitors and memories are still there after full reloads (localStorage `hayya-demo-v1`) |
| 14 | Profile | Pass | Profile shows the companion portrait, EN/AR name, bond level, items unlocked (9 of 11 by then) and discoveries (stories read, species met) |
| 15 | XP & passport | Pass | New *Ghaf Tree* stamp collection (4 stamps), 4 quests, 2 badges on **Play**. Reading 5 stories completed the quest (+100 XP). An approved memory gave *Roots of the Ghaf* (+60 XP) |
| 16 | Mobile | Pass (emulated) | 390 px iframe: the scene keeps the tree and visitor in frame, no horizontal scroll on `/ghaf` or `/ghaf/companion`. Not tested on a physical phone |
| 17 | Accessibility & reduced motion | Partial | The leaf and visitor are real `<button>`s with descriptive labels, and modals trap focus. A **Pause motion** button (`aria-pressed`) pauses all scene animation (verified). A `prefers-reduced-motion` rule turns the scene's animations off, so the leaf rests already landed. The rule is present in the built CSS, but the OS setting itself was **not** toggled during testing. No screen reader was used |
| 18 | Existing pages still work | Pass | All existing routes return 200; Discover, Play, Profile, Admin and Map render; Discover shows the new "From the Ghaf tree" band |

### Memory and moderation flow

- The form blocks a phone number ("Please remove a phone number — it can't be published.") and requires the two consent boxes. Submitting creates a **Pending review** memory and completes the "Share a memory" quest.
- As the moderator (Aisha): the memory appears under **Ghaf memories** with the sender's real name, the attribution they chose, visibility, consent answers and automatic flags. **Approve** gives the member the stamp, XP and a notification.
- Seeded memories cover all four states: Approved ×2, Pending ×2 (one photo marked "Moderators only"), Needs changes ×1, Rejected ×1 (it included a turtle nest location and a phone number).

## Not tested / known gaps

- **Photo upload with a real file**: the browser tool cannot pick local files, so the canvas compression path was not exercised end to end.
- **Member edit and resubmit** of a "Needs changes" memory, and the moderator's **Reject** and **Needs changes** buttons, were not clicked during this run. The code paths exist; the seeded states show how they render.
- **Midnight rollover** while the page is open: the date is re-read every minute, but this was not observed live. Date logic was checked with `?date=`.
- No physical phone, no screen reader, and no OS-level reduced-motion toggle.
- The localStorage of `localhost:3001` in this Chrome profile now holds modified test data. Use **Reset demo data** in the sidebar to restore it.

## Fixes made during QA

- The drifting-sand streaks looked like hard bars, so they were softened. The landed leaf was enlarged, and its glow became a ring instead of a filled disc.
- Stamp celebrations always showed "+150 XP" (an older default) whatever was awarded. Each stamp now shows the XP actually given. This also fixes the existing Qahwa, Spotter and Host stamps.

## Update: Ghaf mode (3D), 14 Dec 2026

After feedback, the flat photo scene was replaced by a full-screen 3D experience inspired by immersive sites such as hatom.com. No design or assets were copied.

- `/ghaf` is now **Ghaf mode**. A loader leads to "Click to enter" (with an option to enter without sound), then a 3D desert at dusk generated in code with three.js (MIT). It has wind-shaped dunes, a sky with stars, a procedural ghaf tree with swaying foliage and synthesised wind.
- **Navigation:** click or tap the sand to walk, drag or swipe to look, WASD/arrow keys. The HUD has a leaves counter, a dot per fallen leaf, a nearest-leaf compass and today's visitor.
- **Collecting:** each fallen leaf glows on the sand under a light beacon. Walk to it, or click it, to collect it and open its story. Today's leaf falls from the canopy after you enter. Leaves still on the tree glint in the canopy.
- The old page moved to `/ghaf/journal` (archive, filters, memories, share form). Quest and notification links were updated.

Tested in Chrome on a production build:
- the loader and Enter work
- walking by clicking the sand works
- the "Nearest leaf" compass walks you to the leaf, which is then collected and opens its story
- today's leaf falls and can be collected
- in QA mode, the daily XP is correctly not awarded
- the visitor shows in the scene
- the headline shrinks after you move
- tsc, lint and build all pass, and every route returns 200

Not tested: real phone touch controls (only the narrow 500 px Chrome window), frame rate on low-end devices, the wind sound (I entered without sound while testing), and WebGL fallback on a browser without WebGL2.

New dependency: `three` (MIT, free). The 3D engine is loaded only on `/ghaf`.


## Update: live sky and Sand to Stars journey, 14 Dec 2026

Checks run: `tsc`, `eslint` and `next build` all pass (29 routes including `/journey`). The production server returns 200 for `/`, `/journey` and `/ghaf`.

**Astronomy** (script run with Node against `skyClock.ts` for 14 Dec 2026): sunrise about 7:00 am, solar noon altitude 43.1°, sunset about 5:35 pm, which matches published times for Abu Dhabi. The moon is a 22–27% waxing crescent, setting in the west in the evening. Canopus rises in the south late at night.

**Tested in Chrome, desktop 1280×800:**
- The loader finishes in about 1 s (timed with `?perf=1`).
- Enter silently and Enter with sound both work, with no console errors.
- All five chapters render at live night (11 pm), midday preview and sunset preview.
- Chapter titles fade in at each hero view.
- In-world markers appear on the hero subjects; clicking *The ghaf* opens the side panel.
- The time panel presets and *Back to live time* work.
- The night-chapter time-lapse runs from a midday preview to 10:00 pm.
- Escape closes the panels.
- The ending screen shows.

**Tested in Chrome, mobile 400 px wide:** layout, chapter dots, time chip, title and sound start.

**Ghaf mode:** live night sky and sunrise preview render; leaves still glow; no visitor in the scene; no console errors.

**Bugs found and fixed:**
- The night was almost black, so night ambient light, exposure, stars and moon were raised.
- The moon texture painted its dark side as an opaque grey disc.
- Shrubs and mangroves read as green boulders, so they were rebuilt from twig and leaf cards.
- Sand ripples showed on rock and mud, so ripples are now masked to sand.
- Wadi walls were low and sandy, so they are now steeper, taller and rock-coloured.
- Boulders floated on steep slopes, so they are now sunk by slope.
- Scroll-to-camera mapping was off by half a station: the hero view sat between stations, so markers were behind the camera.

**Not tested:** a real phone (touch scrolling, frame rate, heat), Safari, audio by ear (the sound graph starts without errors, but nobody listened), screen reader, OS reduced-motion, the WebGL fallback page and long sessions. The adaptive-quality step (pixel ratio drops when frames are slow) did not trigger on this machine.
