# Hayya: project progress

## Done

### Core prototype (earlier)
Discover, Live Map, Marketplace, What's Happening, Organise (AI co-pilot in free demo mode), Play, Profile, Seller studio, Moderation and credits. The app is also an installable PWA. Deployed at https://hayya-tau.vercel.app.

### Ghaf Tree & Wildlife Companions (14 Dec 2026)

**Routes**
- `/ghaf`: the Ghaf tree scene (حكاية غافة), today's leaf and visitor, archive with category filters, community memories, a memory submission form and a tester date preview (`?date=YYYY-MM-DD`).
- `/ghaf/companion`: choose, preview, change and customise a wildlife companion.

**New files**
- `src/data/ghaf.ts`: 26 documented stories in 10 categories (EN + AR titles, AR summaries, facts, sources, related places/events) and 6 fictional seeded memories, labelled, in 4 review states.
- `src/data/wildlife.ts`: 9 species (oryx, sand gazelle, red fox, hare, sand cat, dhub, desert hedgehog, saker falcon, hoopoe), plus 11 customisation items with unlock rules and bond levels.
- `src/lib/ghafSchedule.ts`: Asia/Dubai day key, deterministic story and visitor order, archive.
- `src/components/ghaf/`: `GhafView`, `GhafScene`, `GhafLeaf` (SVG bipinnate leaf), `StoryDialogs`, `MemoryForm`, `MemoryModeration`, `CompanionView`, `CompanionPortrait`, `ProfileCompanion`, `GhafBand`, `useGhafDay`.
- `src/app/ghaf/page.tsx`, `src/app/ghaf/companion/page.tsx`.
- Assets: `public/ghaf/scene.jpg`, `public/wildlife/*.png` (9 cut-outs) and 9 new story photos in `public/images/`.

**Changed files**
- `useHayya.ts`: `ghaf`, `memories` and `companions` state, plus actions (read story, meet visitor, submit and moderate memory, choose and customise companion). Stamp celebrations now show the XP actually awarded.
- `play.ts` and `types.ts`: "Ghaf Tree" stamp collection (4 stamps), 4 quests, 2 badges.
- `PlayView`, `ProfileView`, `DiscoverView`, `AdminDashboard`, `nav.ts`, `Icon.tsx`, `trust.tsx`, `globals.css`, `credits/page.tsx`, `imageCredits.ts`, `README.md`, `public/sw.js` (cache v2).

**How the daily selection works**
The browser reads today's date in Asia/Dubai. Days since 1 Dec 2026 index into a fixed, seeded shuffle of the 26 stories; the visitor uses a separate fixed shuffle of the 9 species. Everyone sees the same leaf on the same day, with no server and no runtime randomness. The archive is every day from the epoch to today, without repeats.

**Everything is free**
No paid APIs, AI services, keys or accounts. Higgsfield was not used: its terms describe registration, paid subscriptions and credits, and no free tier could be confirmed. All photos are from Wikimedia Commons under CC licences, stored locally and credited at `/credits`. Animal backgrounds were removed on-device with Apple's Vision framework.

### Sand to Stars journey and live sky (14 Dec 2026)

**What it is**: `/journey`, a full-screen, scroll-driven 3D journey through five UAE landscapes in one continuous world: The Sands (Al Dhafra dunes), The Ghaf Woodland, Mountains & Wadis (Hajar, labelled as outside Al Dhafra), Coast & Mangroves (grey mangrove with pneumatophores), The Desert Night. Each chapter has a title (EN + AR), a one-line story, an "About this landscape" panel and in-world markers with facts and a source to check. It ends with an "Al Dhafra, tonight" moment linking back to Hayya and the Ghaf tree.

**Live sky (shared by the journey and Ghaf mode)**: sun and moon positions for Al Dhafra (23.68° N, 53.7° E) from the real clock, with moon phase, stars that turn with sidereal time, a Milky Way band, and Suhail (Canopus) marked when it is above the horizon. Lighting, fog and exposure follow the sun's altitude through night, dawn, sunrise, day, golden hour, sunset and dusk. A **time chip** opens a preview panel (Sunrise, Midday, Sunset and Night presets from today's computed times, plus a slider), clearly labelled *Preview mode · not the real time*. The night chapter time-lapses from the current time to 10 pm tonight and shows a *Time-lapse* label, the one place a chapter changes the sky.

**Decisions**: no animals in the 3D scenes (the owner's call: no free, licensed, realistic, rigged models of oryx, sand gazelle or sand cat exist, and stylised or low-poly ones were ruled out). The wildlife visitor was removed from the Ghaf tree scene, as the brief asked; it remains in the Ghaf journal and the quest now points there. All five chapters were built in one rough pass, at the owner's request.

**New files**: `src/lib/skyClock.ts`, `src/data/journey.ts`, `src/app/journey/page.tsx`, `src/components/journey/` (`JourneyExperience`, `JourneyBand`, `SkyTime`, `world/journeyEngine.ts`, `world/sky.ts`, `world/flora.ts`, `world/noise.ts`, `world/journeySound.ts`).
**Changed**: `ghaf/world/engine.ts` (live sky, visitor removed), `GhafMode.tsx` (time chip and preview, visitor removed), `nav.ts` (Sand to Stars), `DiscoverView.tsx` (journey band), `play.ts` (wildlife quest → journal), `README.md`.
**Stack**: three.js only (already installed). No React Three Fiber, GSAP or Lenis: native scroll with an eased camera does the job, so no new dependencies. No downloaded assets; sound is synthesised.

## Next steps (not done)
- Journey polish: denser vegetation near the camera, better rock detail in the wadi, a proper Ghaf hero tree, bloom and depth of field, chapter-specific sound cues.
- Real accounts and server-side permissions (the shared demo data is public and uses the four demo personas).
- Push updates (WebSocket or server-sent events) instead of polling, if usage grows.
- Real backend for memories (storage, moderation queue, image hosting) and accounts.
- Native-speaker review of the Arabic, especially the new organising and chat strings.
- Test on a physical phone, with a screen reader and with OS-level reduced motion.
- Commission or source a UAE-photographed hedgehog, dhub and hoopoe (current photos are from Kuwait, Sri Lanka, etc., noted in the app).
- More stories so the cycle is longer than 26 days; have a cultural expert review the stories and Arabic text.

## Ghaf mode rebuilt in the journey style (14 Dec 2026)

- Ghaf mode is now a single hero ghaf in the journey's look (same tree builder, sky, post effects and dust). The walk-around desert with scattered leaf beacons is gone.
- **One leaf a day.** The tree holds the leaves still to come (golden, hanging in the canopy; tap one to see how many days until it falls). Each day at Dubai midnight one leaf becomes "today's leaf": it falls with a swinging motion, lands on the sand with a ring, and a tap opens its story. Earlier uncaught leaves are listed under **Leaves** and open directly.
- **Notifications.** When a new day's leaf falls, Hayya adds an in-app notification (once per day). With **Alert me when a leaf falls** on and browser permission granted, it also shows a system notification. Limitation: this only fires while Hayya is open in a tab; there is no push server, so closed-app alerts are not supported.
- Cadence is daily because there are 26 stories; hourly would need many more stories.
- Old files `ghaf/world/engine.ts` and `ghaf/world/sound.ts` were removed; Ghaf mode uses `ghafEngine.ts`, shared `journey/world/fx.ts` and `journeySound` (with a chime on pick-up).
- Tested in Chrome desktop: loader, fall, landing, Go to the leaf, pick-up and story panel, count update, scroll under the canopy, Leaves menu, Escape, midday preview, no console errors; journey re-checked after the effects refactor. Not tested: real phone, Safari, system notification delivery.

## The Living Ghaf: sharing, Arabic and wildlife companions (15 Dec 2026)

Added to the existing app (nothing replaced):

- **Bilingual interface.** `src/lib/i18n` (EN/AR dictionaries, `useT()`), a persistent language switch, real right-to-left layout (logical Tailwind classes, mirrored arrows), Arabic fonts (IBM Plex Sans Arabic, Amiri). User content keeps its language and is labelled.
- **Sharing Circle** (`/ghaf/sharing`): four branches, search, filters, detail dialog with deep links (`?c=`), interest requests that refuse phone numbers and emails, contributor controls (completed / open again). No prices, ads, rankings or leaderboards.
- **Share with your community** (`/ghaf/sharing/new`): category, language, title, description, optional area, photo (resized on device), voice (record up to 60 s or a 1 MB file), display identity, contact route, consent per item, Roots suggestion, permission confirmation; the exact confirmation text; "Your contributions" with status and moderator notes.
- **Moderation** (`/admin#sharing`): queue with automatic flags, private details, consent, approve / needs review / reject / archive with a note, review history. Automatic checks only flag; unverified history is always sent to a person.
- **Community leaves on the tree**: every approved contribution (and approved journal memory) has a permanent, hash-placed leaf on its branch sector. New leaves unfold with a short breeze once, then stay. Tap a leaf for a side panel that keeps the tree in view; **Branches** opens the legend; `/ghaf?leaf=<id>` opens a leaf directly.
- **Roots of Generosity** (`/ghaf/roots`): illustrative bilingual stories (clearly marked as not real people) with device read-aloud, plus approved community stories that honour someone.
- **Wildlife companions** (`/ghaf/companion`): 28 UAE species built in code with their own silhouettes and idle behaviours, habitat gallery, live 3D preview with drag-to-turn, customisation and saving; shown on Profile, the Ghaf page and the avatar badge. three.js loads only where a companion is drawn.

Checked in Chrome: companion gallery, live stage, save (EN and AR); Sharing Circle filters, Arabic and English search, deep link, interest (phone number refused); share form validation, photo, flags, confirmation; moderator reject with note and approve; the approved leaf growing in Ghaf mode; leaf panel; `?leaf=` in Arabic. No console errors. `tsc`, `npm run lint` and `npm run build` pass. No horizontal overflow on the new pages, Profile and Admin at 390, 768, 1280 and 1440 px in both languages (found and fixed an existing Profile overflow at 390 px).

Not done / known gaps: older pages are not translated yet; microphone recording was implemented but not exercised in automated testing (no microphone in the test browser); the read-aloud voice depends on voices installed on the device; no real backend, so contributions and media stay in one browser.

## Minimal home, real nearby places and full Arabic (15 Dec 2026)

- **Home rebuilt, minimal.** Full-screen dune photo with a slow ken-burns (still under reduced motion), the wordmark, one line, a search pill and **Near me**. Below: search results, Nearby, This week, Explore and four tiles. Eyebrows and taglines were removed from section and page headers across the app.
- **Real everyday places.** `public/data/al-dhafra-places.json`: 587 named OpenStreetMap places in Al Dhafra (cafés, restaurants, groceries, shops, fuel, health, mosques, parks, beaches, stays, sights, services), a snapshot fetched 14 Dec 2026, ODbL, credited on the home page, map and `/credits`. Shown as small dots on the map with their own filter group, a detail panel (directions and OSM links, hours marked unverified), and `?osm=` and `?near=1` deep links. Code: `src/lib/nearby.ts`.
- **Live location.** Opt-in **Near me** (home and map) uses `watchPosition`; the position stays in memory, is never sent or stored, and sorts places by distance and shows a blue dot with its accuracy circle. Falls back to Madinat Zayed when denied or far from Al Dhafra.
- **Arabic everywhere.** `tx("English")` looks up `src/lib/i18n/ar-ui.ts` (about 2,100 entries, keyed by the English text) and falls back to English; `<main key={lang}>` re-renders pages on a switch. Covers every page and the seeded demo content, plus dates, prices (درهم) and distances (كم / م). Browser auto-translate is turned off (`translate="no"`) so Chrome does not translate the Arabic back. Arabic search matches translated names on Discover, Map and Marketplace.
- Phone layout: grid items could be pushed wider than the screen by a tab strip or long heading (Events, Organise, Organiser dashboard, Play, Seller studio, storefront at 390 px). Fixed with one rule in `globals.css` (`.grid > * { min-width: 0 }`); all pages re-checked at 390 px in both languages.
- Not done: a native-speaker review of the Arabic; testing real GPS on a phone (the browser permission prompt needs a person to accept it).

## Towns chapter, sign-in ending and first-visit intro (15 Dec 2026)

- New chapter 06 **The Towns** (`src/components/journey/world/region.ts`): a stylised night model of Al Dhafra "in digital-twin style": land with a survey grid, sea and glowing coastline, main roads with moving car lights, Liwa farms along the crescent, town blocks, and a beam and ring for each town. The camera tours eight towns (Liwa, Madinat Zayed, Mirfa, Sir Bani Yas, Delma, Ruwais, Ghayathi, Sila) and lingers at each; a card shows the town in view, with a "More about" panel (facts and sources). The chapter fades in from the desert night. It is labelled as illustrative: not a live digital twin, no real-time data.
- The ending is now a **demo sign-in** (`JourneySignIn.tsx`): four demo accounts (member, organiser, business, moderator). Picking one sets the role and opens `/`. A **Skip** button opens it at any time. The card says plainly that there are no real accounts or passwords.
- **First visit**: `/` redirects once to `/journey` (`src/lib/intro.ts`, localStorage `hayya-intro-seen`); visiting the journey sets the flag. Sand to Stars stays in the sidebar for replaying.
- Arabic strings for all new text; service worker bumped to `hayya-v7`.
- Tested in Chrome (dev and production build): redirect on first visit, towns overview and stops (card text in Arabic and English), wheel back up from the ending, Skip, sign-in as organiser and as moderator (role stored, lands on `/`, no second redirect), 390px layout, no console errors. `tsc`, lint and build pass. Not tested: real phone, Safari.

## Towns at street level (15 Dec 2026)

- Each of the eight towns now has a street-level 3D set (`src/components/journey/world/townSets.ts`). The tour flies over the regional map to a town, dives in (short fade), travels down the main street (dual carriageway, palms and lamps on the central reservation, shops with lit fronts, villas behind compound walls with lit windows, moving cars), sweeps around the town's landmark, rises back to the map and moves on.
- Landmarks: Mezaira'a Fort, date palm farms and the dunes (Liwa); Al Dhafra Festival grounds, market and town centre (Madinat Zayed); beach and corniche and a fishing harbour with boats (Mirfa); the monastery remains and Arabian Wildlife Park (Sir Bani Yas); Delma Museum, a heritage mosque and the ferry harbour (Delma); the refinery and petrochemical complex with a flare (Ruwais); the town mosque, market and farms (Ghayathi); the fishing harbour and the road west to Saudi Arabia (Sila). Labels are in English or Arabic.
- Honest framing: homes and streets are representative, and landmarks are placed approximately and modelled loosely; generic buildings carry no names. On-screen notes say it is not a live digital twin.
- The towns chapter is now 5 chapters' worth of scroll. Checked in Chrome: every town at street level and at its landmark, the map flights between towns, the ending sign-in, no console errors, about 54 fps in the heaviest town (Ruwais) on this Mac.

## Event-first structure and event organising (15 Dec 2026)

Deployed on 15 Dec 2026 together with the shared data below.

- **Structure.** The navigation is now Home, Events, Organise (highlighted), Live Map, Marketplace, Community, Chats and Profile, with Sand to Stars, Ghaf Tree, Sharing Circle and Play under *More to explore*. The home page shows four curated events, an Organise band (*Create an Event*, *Explore Organising Tools*, continue a draft), a short Nearby list and previews of Map, Market, Community and Play. New `/community` page.
- **Events** (`/events`): search, date chips, filters kept in the URL, browse or calendar view, shelves (today, this weekend, coming up, themed shelves, recently ended). The event page has RSVP with a waiting list, registration closing, a map pin and Google Maps directions, announcements, feedback after the event and similar events. Online events stay off the map; the map's event popup has RSVP and directions.
- **Organise** (`/organise`): Co-Pilot card, six templates, My events, Drafts, Collaborations, organising tools and an eight-step youth-led organising path linked to the organiser portfolio (no leaderboard).
- **Create Event** (`/organise/new`): six steps with a progress bar, automatic draft saving, validation that clears as you edit, map pin picking, budget lines and requests, and a review step. Submitting sends the event to moderation; `?draft=`, `?edit=` and `?template=` open the wizard pre-filled.
- **Event workspace** (`/organise/events/[id]`): overview with *Needs attention*, private registrations with attendance, waiting list, volunteer requests, announcements, budget and support, partners, the plan and, after the event, feedback and an outcome note.
- **Fundraising & support** (`/organise/fundraising`), **Partner directory** (`/organise/partners`), **proposal builder** (`/organise/events/[id]/proposal`), **proposal thread** (`/proposals/[id]`) and **printable proposal** (`/proposals/[id]/print`). Statuses go from Draft through Sent, Viewed, Interested, In discussion, Accepted, Declined and Withdrawn, with a history. Pledges count as secured only once the organiser confirms them. No money moves through Hayya.
- **Event chat** (`/chats`, `/chats/[eventId]`): one chat per event for people going and its organiser, a different nickname per event, phone numbers and emails refused, report, block, organiser hide, moderator review at `/admin#chat`, read-only after the event. It syncs between tabs of the same browser only.
- **Data and permissions.** `src/store/eventsSlice.ts` holds drafts, registrations, announcements, chat, reports, budgets, requests, commitments and feedback (store version 2, with a migration from version 1). Every action checks `src/lib/events/access.ts`: only an event's organiser can manage it, proposals are visible only to their writer and recipient, and attendee lists only to the organiser and moderators. Notifications go to the person concerned (the event owner on approval, people promoted from the waiting list, everyone registered for an announcement).
- **Removed**: the older fundraiser pages, the organiser dashboard, the plan workspace and the simulated business reply. The old URLs redirect (`next.config.ts`).
- **Fixed along the way**: pop-up dialogs lost focus after the first typed character (every dialog in the app); arrows in Arabic were mirrored twice, so they pointed the wrong way; a malformed AI request returned 500 instead of 400.
- **Arabic**: about 600 new interface strings added to `ar-ui.ts`, written by the AI coding assistant and not yet reviewed by a native speaker.
- **Tests**: 21 unit tests (`npm test`). The browser journeys are listed in the README.

## Shared data across devices (15 Dec 2026)

- **Database**: a free Neon Postgres database (plan `free_v3`) added through the Vercel marketplace with the owner's approval and connected to the hayya project (`DATABASE_URL`, server-side only). One table, `hayya_records` (collection, id, JSON data, deleted flag, sequence number), created automatically on first use.
- **API** (`src/app/api/sync/route.ts`): `GET ?head=1` (cached at the edge for 2 s), `GET ?since=N`, `POST { changes }`. The server checks collection names, ids, record size (40 KB), batch size (50), embedded files, abusive text and contact details in messages, and rate-limits writes.
- **Client** (`src/lib/sync/`): `records.ts` (pure diff and merge, unit-tested), `client.ts` (watches the store, queues changes in localStorage, sends them, polls for others' changes, pauses in background tabs). Shared: events, plans, registrations, announcements, chat, chat reports, proposals and collaborations, commitments, budget items, support requests, feedback and notifications. Not shared: drafts, saved items, cart, passport and points, Ghaf data, and wildlife sightings (their records hold exact locations).
- **UI**: a **Shared / This device only** badge in the top bar with an explanation; reset only resets this device and reloads what's shared; wording about "saved in this browser" updated.
- **Also fixed**: Co-Pilot schedule offsets ("+30 min") now show as clock times from the event start; chat refuses abusive language before sending.

## Minimal text pass (15 Dec 2026)

- Removed taglines, intro paragraphs, page and section subtitles, explanatory notes and long demo disclaimers across every page (home, events, organise, chats, market, seller studio, moderation, play, profile, map, Ghaf, sharing, journey, credits, role switcher).
- Every demo or sample marker is now one small italic "Demo" (`DemoTag`, Arabic «تجريبي»); its longer explanation stays as a hover title. Demo-mode AI also shows only "Demo"; a live model still shows "Live AI".
- Kept the short facts that matter: "No payment is taken", "Paid at the event", "No money moves through Hayya", photo and OpenStreetMap credits, privacy errors and consent checkboxes.
- Arabic added for every new string. Checked: tsc, eslint, 26/26 tests, production build, all routes 200, pages read in English and Arabic, no console errors.

## Pictures and logos for every place and business (15 Dec 2026)

- Every everyday place from OpenStreetMap (587: cafés, restaurants, groceries, mosques, fuel, parks, beaches, stays, sights…) now has a category picture drawn in code (`PlaceArt`), on the home "Near you" list and in the map list and pop-up. Hayya has no licensed photos or logos of these real places, so it doesn't use their brand logos or stand-in photos.
- Each fictional demo business has a generated monogram logo (`BizLogo`) on business cards, storefronts, product pages, the seller studio, event sponsors, the partner directory and the map pop-up.

## Sign-in screen (17 Dec 2026)

- New `/signin`: a normal-looking sign-in (email, password with show/hide, **Sign in**) plus four **Continue as …** demo account cards that fill the form and sign in. Labelled *Demo* in small print: only the four sample accounts exist, any password works, nothing leaves the device.
- Lands on each persona's home (organiser → Organise, business → Seller studio, moderator → Moderation, member → Home), or on `?next=` (same-site paths only).
- The home page now opens sign-in until someone signs in on the device, instead of sending first-time visitors to the Sand to Stars journey. The journey's own ending still signs in. **Sign out** added to the sidebar and the More menu; **Switch role** is unchanged.
- Code: `src/lib/session.ts` (demo emails, form check, signed-in flag in localStorage `hayya-signed-in`), `src/components/shell/SignInView.tsx`, `tests/session.test.mts` (3 tests). Arabic for every new string.
- Checked: tsc, lint, 29/29 tests, production build; in Chrome at phone width: wrong email error, demo card → Organise, sign out → home redirects to sign-in, Arabic right to left, no console errors.

## Polish pass: font, accounts, follows, messages (17 Dec 2026)

- **Font**: Plus Jakarta Sans for headings and text, IBM Plex Sans Arabic for Arabic. The hayya wordmark and business monograms keep Fraunces (and Amiri for حيّا) through `font-brand`. Two shared heading styles (`type-page`, `type-section` in globals.css) used by every page; all-caps tracked labels replaced with sentence case.
- **Ids**: record ids get 64 random bits (`src/lib/ids.ts`) so two devices can't make the same id.
- **Personal accounts** (`src/lib/account.ts`): Create account on the sign-in screen; permanent UUID; on the device only, with the public part shared as a `profiles` record. Signed in, you are a resident. Identity: `src/lib/identity.ts`, `useMe`, `useViewer`, `useMyId`.
- **Follows** (`src/lib/social.ts`, `src/store/socialSlice.ts`): follow businesses and organisers from storefronts, organiser profiles and event pages; follower counts; Profile → People you follow and their upcoming events; followers notified when an event is published.
- **Messages**: residents start, businesses and organisers reply; block, report, moderation queue (`/admin#chat`); `/messages/[id]`; listed under Chats. Event chats stay anonymous. **How chats work** states the rules.
- **Notifications** can target one person (`userIds`), so personal accounts get their own.
- **Server**: `/api/sync` shares five new collections and checks their shape.
- **Home**: hero has *Organise an event* and *Find local makers*; the Organise block comes first, with the three steps of the loop.
- **Navigation**: main menu is Home, Events, Organise, Marketplace, Chats, Profile; Live Map and Community head *More to explore* (nothing removed).
- **Fixed**: a hydration mismatch when signed in with a personal account (render code now reads identity from the store).
- Not done: a server for accounts and permissions; messages are readable in the raw shared data.

## Fonts: Dafora and Anallop (17 Dec 2026)

- At the owner's request, text uses **Dafora** and headings use **Anallop** (both from dafont.com, files in `src/app/fonts`, loaded with `next/font/local`; no new package). Plus Jakarta Sans removed. The wordmark keeps Fraunces/Amiri (`font-brand`); Arabic keeps IBM Plex Sans Arabic.
- Anallop's free demo draws numbers as placeholder blocks, so its `unicode-range` leaves out 0–9 and numbers come from Dafora. Anallop has one heavy weight, so fake bolding is turned off on headings.
- Licences: Dafora's file says personal use only; Anallop is a demo. Noted in the README credits; commercial use needs the designers' licences.

## Co-Pilot fix, new fonts, Organise page (17 Dec 2026)

- **Event Co-Pilot fixed.** It took the first theme with any matching word, so "yoga on the beach" became a beach clean-up and "food trucks" a cooking class. It now scores every theme, has arts, wellness and talk themes, reads Arabic ideas and town names (including Sir Bani Yas and Jebel Dhanna), and says when an idea is too short instead of greying out the button. Two new tests.
- **Fonts:** the owner found Dafora and Anallop wobbly. Text is now **Quicksand** and headings **Comfortaa** (dafont.com, both SIL Open Font Licence, with full numbers and real 300/400/700 weights). Page and section titles are bold. Wordmark unchanged. Dafora and Anallop removed.
- **Organise page:** a photo banner with an idea box. Typing an idea opens the Co-Pilot with the plan already made (`/organise/copilot?idea=…`). Templates are photo tiles with their one-line description; organising tools are coloured tiles. My events, Drafts, Collaborations and the youth path are unchanged.

## Original fonts back (18 Dec 2026)

- At the owner's request the app uses its original fonts again: **Manrope** for text and **Fraunces** for headings and the wordmark (Amiri and IBM Plex Sans Arabic in Arabic). The dafont files are removed. Headings keep the shared `type-page` and `type-section` sizes.

## Final push before submission (18 Dec 2026)

- **Funding and support** (`/organise/funding`): 14 real organisations and requirements from official sources, checked 18 Dec 2026; a rules-based assistant that matches an idea or event, flags when a licensed partner is needed and drafts a message or proposal from the organiser's own figures; saved requests on the device. Linked from home, Organise, the Co-Pilot, the event workspace and the menu.
- **Guided tour** of the real interface and first-visit page tips; restart from Profile › Settings, the sidebar or the phone menu.
- **How Hayya could run** (`/about`).
- Removed the optional paid AI path and the Anthropic package. Deleted my test records from the shared database.
- 43 tests. README rewritten at the top, with "Changes since Milestone 3".

## UAE-wide platform, business onboarding and 3D map (19 Dec 2026)

- **UAE-wide.** Seven emirates with their cities and areas (`src/data/uae.ts`, Al Dhafra towns kept under Abu Dhabi). Top-bar picker, events filter and search work by emirate or area. Copy no longer says Hayya is only for Al Dhafra; Al Dhafra stories, journey and funding stay.
- **Real accounts** (`/api/auth/*`): resident, business or organiser, on any device. Admins are the emails in `HAYYA_ADMIN_EMAILS`.
- **Business onboarding** (`/business/setup`): details, location (emirate → area → pin), logo and cover, products, verification (licence number, authority, private licence upload, contact, terms), review. Submit stays off until the checklist is complete; the server checks again. At least 4 complete products (photo, description, price or price on request).
- **Review** at `/admin` → Business applications → `/admin/businesses/[id]`: start review, approve, request changes or reject (note required). The business sees the status, history and reviewer notes, and gets notifications.
- **Business dashboard**: overview, products (add, edit, availability, remove), enquiries (questions, order requests, collaboration) with status.
- **Marketplace and map**: only approved businesses are public, with an "Approved by Hayya" badge. Enquiries need sign-in; no payments.
- **3D Live Map**: MapLibre with free OpenFreeMap tiles, 3D buildings, terrain and hillshade, tilt and rotate, 2D/3D toggle, emirate jump, approved shops and shared sightings as pins.
- **Sightings**: location by "Use my current location" (asked only on click), search or drag the pin; selection shown before submitting; wildlife always approximate (~5 km). Shared sightings go to admin review. `/sightings/[id]` shows the photo and "Want to visit this sighting?" with Google Maps and Waze links to the sighting's public coordinates; owners can hide the exact pin or delete.
- **Arabic**: all new text has entries in `ar-ui.ts` (365 new). Needs a native speaker's review.

## Roles, moderation and notifications (19 Dec 2026)

- **Menu by role.** Residents: Home, Events, Live Map, Marketplace, Chats, Profile; Organise moved under More. Organisers keep Organise in the middle. Moderators don't see Funding (funding isn't a moderator task).
- **Become an organiser** (`/profile/organiser`, linked from Profile): public name, private contact, emirate and area, intro, experience, event types, why, anything else. Draft → Submitted → Under review → Approved / Changes requested / Rejected. Approval (by a moderator, never by yourself) adds organiser tools; the resident account stays.
- **Suggest an idea** (`/ideas/new`, `/ideas`): anonymous to organisers; a moderator checks it first. Organisers see "Ideas from the community" on Organise and at `/organise/ideas` (search, filter, save, "considering", start planning in the Co-Pilot; no event is created automatically). Moderators see an anonymous reference (M-XXXXXX), never a name.
- **Organise page:** "Organise an event" and "Find funding" buttons at the top; the "Have an idea?" box can be closed, and stays closed on the account across sign-outs.
- **Organisers directory** (`/organisers`, `/organisers/[id]`): public profile without contact details, published events, follow, following/followers, message, report.
- **Organiser messages** (server conversations, in Chats): private between the two, report a message or conversation, block.
- **Moderation** (`/admin` with tabs): Overview (waiting, in progress, recent decisions), Businesses (documents with preview, download, missing or damaged files flagged; Approve, Request changes, Decline with a required reason), Organisers, Community (sightings and ideas with status and history; Sharing Circle and Ghaf from the demo world), Chats (reported and official conversations: remove message, remove or add member, pause, close, reopen, resolve reports, official message, announcement; moderators can only open a private chat after a report and every look is logged), Reports, Quests (weekly quests for Play with dates, points, publish, unpublish, archive; duplicates refused), History (audit log).
- **Notifications:** Settings → Notifications (`/settings/notifications`) with one switch per category for each of the person's roles, saved on the account. The bell merges server notifications for the current view with the demo ones, respects the switches, and has dismiss and "Clear read". In-app is the only channel.
- **Tests:** 19 new unit tests (`tests/roles.test.mts`); 56-step API journey and screenshots of every new screen at 390 px (English, Arabic) and 1440 px.


## Feedback round: demo personas, moderation design, resident and organiser flows (19 Dec 2026)

- Moderation works for the demo moderator persona (Aisha) as well as a signed-in moderator account. Every tab (Overview, Businesses, Organisers, Community, Chats, Reports, Quests, History) uses the demo world when there is no moderator account. Decisions are saved with the demo world (`src/store/demoSlice.ts`).
- New design: a photo header on every moderation page, pill tabs with counts, and cards that match the rest of the site.
- Business listings open at `/admin/businesses/[id]` and show details, a "before you decide" checklist, documents (open a clearly marked sample page; missing ones are flagged) and approve/decline with a reason.
- Moderator menu: Sand to Stars, Ghaf Tree, Play, Sharing Circle and Funding are hidden. The pages still exist. Sharing Circle and Ghaf memories are approved or declined under Moderation → Community.
- Quests: the demo moderator can create, edit, publish, unpublish and archive quests. Running quests show in Play.
- Chats: the demo moderator can open any event chat, remove messages, remove or add members, close or reopen a chat, and message an organiser.
- Residents: no Organise in the menu or on Home. They apply from Profile → "Become an organiser" with the full application (the demo resident too, without contact details), and the moderator approves it. "Suggest an idea" works anonymously for the demo resident too.
- Organisers: the idea box can be slid away or closed, and stays gone. Typing an idea opens the Organise an event page with it filled in. Community ideas show on Organise and in a small box on Home. "Other organisers" links to the directory, which includes the demo organisers. Organisers can follow and message other organisers.
- Notifications: moderator notices link to the right tab and map to their switches. Residents get "New community sighting" only when that switch is on.
- Checks: tsc, lint, 82 tests and the build pass. The demo walkthrough was checked at 390 px in English and Arabic and at 1440 px: no page errors, no sideways scrolling.

## Clean-up round: less text, demo data everywhere (19 Dec 2026)
- The "Have an idea?" box on Home can be closed by every role (slide on phones, X on larger screens). The choice is kept per persona.
- Page and section descriptions, taglines, page tips and long instructions removed app-wide. Headings stay. "Show page tips again" removed from Profile.
- Small "Demo" markers are hidden (`SHOW_DEMO_TAGS` in `src/components/ui/trust.tsx` brings them back). The sync badge and demo banners are gone.
- No Sand to Stars link on the sign-in page; the app opens straight to sign-in.
- Sample data in `src/data/demoSeeds.ts`: event chat messages, a reported message, direct messages, follows, community ideas (two from Layla), organiser applications, moderation history and two running quests. Layla has two Ghaf memories. Existing devices get it through store version 3.
- Fundraising opens on the event that has a budget. Empty "Today" and "This weekend" rows on Events are hidden. Business-only pages send the demo business to its studio.
- Seed ideas, quests and the draft event title have Arabic.
- Checked: tsc, lint, 82 tests, build. Every route for all four roles at 390 px: no errors, no sideways scroll. Walkthrough in Arabic at 390 px and English at 1440 px: no errors.

## More real places in Al Dhafra (19 Dec 2026)
- `scripts/refresh-al-dhafra-places.mjs` refreshes `public/data/al-dhafra-places.json` from OpenStreetMap (Overpass) and Wikidata. Both are free and open. It keeps every place already in the file and adds only named places that are not duplicates. Work camps, private homes and coded names are left out.
- Added 72 real places, for 659 in total: attractions, protected areas, forts, a museum, theme parks, the cinema, a golf club, beaches, named dunes and peaks, hotels and shops.
- OpenStreetMap has no new named restaurants or cafés for the region, and no named farms. Google Maps data can't be used: copying it breaks Google's terms, and its places service is paid.
- Wikidata places link to Wikidata. Credits name both sources.
