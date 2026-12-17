# Hayya — Discover · Create · Gather

**Hayya** (هيّا, "come on, let's go") is a hackathon prototype of a community platform for Al Dhafra, Abu Dhabi, built for **Track 2: Community**. It connects event discovery, youth-led event organising, local home and small businesses, community sharing and exploration of the region, in English and Arabic.

**Live demo:** https://hayya-tau.vercel.app

## What it does

- **Discover:** a home page with what's on, everyday places nearby (a real OpenStreetMap snapshot) and smart search.
- **Events:** browse with filters, RSVP with capacity and a waiting list, per-event chat with nicknames, check-in, feedback.
- **Organise:** an event wizard, a rule-based Co-Pilot, budgets and support requests, sponsorship proposals to local businesses, an event workspace, moderation before publishing.
- **Local businesses:** a marketplace and storefronts, order *requests* (no payments), a seller studio that receives proposals and enquiries.
- **Community:** the Ghaf Tree (a daily heritage story in a 3D scene), the Sharing Circle (offer knowledge, things, time or memories), Roots of Generosity, community sightings on a live map.
- **Explore:** *Sand to Stars*, a 3D scroll journey through UAE landscapes and the towns of Al Dhafra; a passport with stamps, quests and wildlife companions.
- **Moderation:** a moderator dashboard for events, sightings, chat reports, memories and contributions.
- **Shared across devices:** events, RSVPs, chats and proposals sync through a small Postgres-backed API.

> All people, businesses, products, events, reviews and figures are **fictional demo data**. Well-known public landmarks (Moreeb Dune, Mezaira'a Fort, Sir Bani Yas, etc.) are real places with approximate coordinates. No partnerships or endorsements are implied. No payments are processed.

## Run it

Requirements: Node 20+ (tested on Node 24).

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (Node test runner)
# or a production build
npm run build && npm start
```

Use **Reset demo data** (bottom of the sidebar) at any time to return to the starting state. All demo state lives in the browser's localStorage (`hayya-demo-v1`).

### Install it as an app

Hayya is an installable web app (PWA) with its own icon and window, home-screen shortcuts, and offline access to pages you've opened. Run the **production** build (`npm run build && npm start`): the offline service worker only registers in production. Then:

- **Chrome / Edge on Mac or Windows:** click the install icon in the address bar, or use **Install the app** in the sidebar.
- **Android:** browser menu → **Add to Home screen**.
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.

To install on a phone, the phone must reach the server over HTTPS (for example a deployed copy). `localhost` only works on the same computer.

### Environment variables (all optional)

Copy `.env.example` to `.env.local`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (e.g. a free Neon database) for shared data across devices (`/api/sync`). Without it, everything stays in each browser. Server-side only. |
| `ANTHROPIC_API_KEY` | Enables live AI on the server (`/api/ai`). Never sent to the browser. |
| `HAYYA_AI_MODEL` | Model override (default `claude-opus-5-5`). |
| `HAYYA_AI_MODE=demo` | Forces the local demo engine even if a key is set. |

Without them, everything still works: data stays in the browser and AI features use the local demo engine, labelled *Demo*. The live demo runs in demo AI mode (no AI key).

## Stack

- **Next.js 16** (App Router, Cache Components, Turbopack), **React 19**, **TypeScript**
- **Tailwind CSS v4** with a custom theme (ivory, sand, terracotta, olive, sage, saffron). Fonts: Dafora (text) and Anallop (headings), IBM Plex Sans Arabic for Arabic; the hayya wordmark keeps Fraunces (Amiri in Arabic).
- **Leaflet** with **OpenStreetMap** tiles (no API key)
- **zustand** (persisted to localStorage) for app state, synced to **Postgres** (Neon, `@neondatabase/serverless`) through `/api/sync`
- **three.js** for the 3D scenes and companions
- **@anthropic-ai/sdk** + **zod** for structured AI output, called only from the server route
- **lucide-react** icons

Main folders: `src/app` (routes), `src/components/*` (features), `src/data` (seed data), `src/store/useHayya.ts` (state and actions), `src/lib/ai` (`demo.ts` local engine, `live.ts` server-only model calls, `client.ts` browser helper).

## Demo journeys

Sign in at `/signin` (the home page opens it until you sign in): type one of the demo emails (`omar@hayya.demo`, `fatima@hayya.demo`, `layla@hayya.demo`, `aisha@hayya.demo`) with any password, or tap **Continue as …**. Switch personas later with **Switch role** (sidebar or avatar menu); **Sign out** is in the sidebar and the More menu.

| Journey | Persona | Try |
|---|---|---|
| A: Find an event and join it | Layla → Omar → Fatima | **Events** → search, date chips and filters (category, area, price, format, places available) → open an event → **RSVP** → **Join Event Chat**. When the event is full, the next person joins the **waiting list**; if someone going cancels, the first person waiting gets the place and a notification. **Directions** opens Google Maps; the Live Map's event popup has RSVP and directions too. |
| B: Create an event | Layla or Omar | **Organise** → **Event Co-Pilot** (free demo rules, labelled) → describe an idea → edit the suggestions → **Create a draft event**, or start from a template → 6-step wizard (Basics, Date & location with a map pin, Attendance, People, Budget & funding, Review) with automatic draft saving → **Submit for review** → switch to **Moderator** → approve → the event is listed. |
| C: Plan the money | Omar | **Organise → Fundraising & support** → pick an event → add costs (estimated or confirmed with the supplier) and resource requests → record support → see total, secured support, pledges kept separate, and the remaining gap. Hayya never collects money. |
| D: Sponsorship proposal | Omar → Fatima → Omar | **Partner directory** (demo businesses, labelled) → **Write a proposal** → choose the event → edit the 10-section draft and support tiers → **Send**. As Fatima: open it from **Seller studio** (marked *Viewed*) → **I'm interested** / **Offer support** / Accept / Decline, or ask a question. As Omar: **Confirm** the pledge so it counts as secured; **Printable version** prints or saves a PDF. Every step is kept in the proposal's history. |
| E: Run the event | the event's organiser | **My events** → event workspace: overview with *Needs attention*, private registrations with attendance, waiting list, announcements (shown on the event page and pinned in the chat), budget, partners, plan, and after the event the attendees' feedback and a short outcome note for the organiser portfolio. |
| Follow and message | your own account → Fatima | **Sign in → Create account** → open a shop (e.g. Nakhla Home Bakery) or an organiser's profile → **Follow** → **Message** (a phone number is refused) → as Fatima, **Chats → Messages** → reply; she also gets *New follower* and *Message from …* notifications. **How chats work** on the Chats page explains the rules. |
| Seller studio | Fatima | **Seller studio** → proposals link to their thread → edit products and availability → reply to and confirm enquiries → **Listing assistant** (description, title, Arabic, promo, FAQ). |
| Ghaf Tree | Layla → Aisha | **Ghaf Tree** opens full-screen *Ghaf mode*: one 3D ghaf tree in the same style as the Sand to Stars journey. Enter → watch today's leaf fall from the tree and land on the sand → tap it (or **Pick up today's leaf**) to read today's story; scroll to come closer, drag to circle the tree; golden leaves still on the tree say how many days until they fall; **Alert me when a leaf falls** turns on browser notifications → tap the time chip to preview sunrise, midday, sunset or night → **Menu → Journal** (today's wildlife visitor lives here) for the archive, category filter and **Share a memory** → switch to **Moderator** → *Ghaf memories* → approve / needs changes / reject. **Choose a companion** → customise backdrop, frame, charm → see it on **Profile**. Testers can preview another day with `/ghaf?date=2026-12-20`. |
| Sand to Stars | anyone | Open it from **More → Sand to Stars** or **Take the Sand to Stars tour** on the sign-in screen. Enter → scroll through five landscape chapters (Sands, Ghaf woodland, Mountains & wadis, Coast & mangroves, Desert night) → chapter 06 **The Towns**: a night model of Al Dhafra; the camera flies to each of eight towns (Liwa, Madinat Zayed, Mirfa, Sir Bani Yas, Delma, Ruwais, Ghayathi, Sila), dives in and travels down its main street past homes, shops, lamps and traffic to a landmark (Mezaira'a Fort, the Al Dhafra Festival grounds, Mirfa's corniche and fishing harbour, the monastery remains on Sir Bani Yas, Delma Museum, the Ruwais refinery, Ghayathi's mosque, Sila's harbour), with a short card and **More about** panel for each town → the journey ends in a demo sign-in: pick one of the four demo accounts and the app opens with that role. **Skip** opens the sign-in at any point. The sky follows the real sun and moon over Al Dhafra. |
| Living Ghaf (sharing) | Layla → Aisha → Layla | **العربية** (sidebar or top bar) switches the whole shell to Arabic, right to left; it persists across refreshes. **Sharing Circle** → filter by Knowledge / Resources / Experiences / Memories, search in either language → open a contribution → **I'm interested** (phone numbers and emails are refused; messages go through Hayya). **Share with your community** → pick a branch, write in English or Arabic, add a photo (resized on the device) or record up to 60 s of voice, choose how your name appears and what may be shown → confirmation. Switch to **Moderator** → **Moderation → Sharing Circle** → read the automatic flags, private details and consent → approve, needs review, reject or archive with a note. Back as Layla → **Ghaf Tree** → a new pale-green leaf unfolds on its branch → tap any community leaf to open it beside the tree; **Branches** shows the legend. **Roots of Generosity** holds illustrative family-archive stories (with *Read aloud* by the device voice) and approved community stories that honour someone. |
| Wildlife companion | Layla | **Ghaf Tree → Choose a companion** (or Profile) → browse 28 UAE species by habitat (Desert, Mountains, Coastal, Marine, Birds), each with its UAE status → drag to turn the 3D character → customise eyes, eye colour, colouring, expression, scarf or hat, and name → **Save companion** → it greets you on **Profile** and appears on your avatar. |
| Contributor + moderator | Layla → Aisha | **Live Map** → **Add sighting** → the pre-check flags sensitive wildlife and blurs the pin to about 5 km → submit (*Pending review*) → switch to **Moderator** → approve, reject with a reason, verify; approve Omar's event and proposals. |

## What's live, what's simulated

| Area | Status |
|---|---|
| Map, tiles, markers, filters, distance | **Real**: Leaflet + OpenStreetMap; landmark coordinates are real but approximate |
| Everyday places (cafés, restaurants, groceries, fuel, mosques, parks, beaches, stays…) | **Real OpenStreetMap data**: a snapshot of 587 named places in Al Dhafra (`public/data/al-dhafra-places.json`, fetched 14 Dec 2026, ODbL). Opening hours come from OSM and are labelled unverified. It is a snapshot, not a live feed. |
| Near me | **Real** device location via the browser's geolocation permission. The position stays in memory on the device, is never sent or saved, and is used only to sort places by distance. Without permission the app uses Madinat Zayed. |
| AI search, event plans, seller copy | **Live** when `ANTHROPIC_API_KEY` is set (labelled *Live AI*). Otherwise the **demo engine** (local rules and templates, labelled *Demo*). Any live failure or refusal falls back to the demo engine, labelled as demo. |
| Business matching, sighting pre-check, idea feed | **Demo engine / seeded**: transparent local rules; ideas are seeded and labelled as such |
| Accounts / login | **On the device**: **Create account** (name, email, password, town) makes a personal account with a permanent UUID. The account lives on that device; its password is kept only as a salted SHA-256 hash there, and its email never leaves it. Only the public part (id, name, town, colour, joined date) is shared, so others can see who follows them or wrote to them. A personal account is a resident. The four demo personas sign in with their demo emails and any password; the role switcher still changes persona. No server checks passwords. |
| Follows | **Shared across devices**: anyone signed in can follow a local business or an organiser (not themselves). Followers are told when the organiser, or an event the business takes part in, is published; Profile lists who you follow and their upcoming events. |
| Direct messages | **Shared across devices**: only residents start a conversation, with a business or an organiser, who can reply but never write first. Either side can block (only the blocker unblocks) or report a message; moderators see only reported messages. Phone numbers, emails and abusive text are refused in the app and on the server. |
| Orders, checkout | **Simulated**: sends an order *request* to the seller studio; no payment, nothing charged |
| Events, registrations, waiting lists, proposals, budgets, pledges, feedback, notifications | **Shared across devices** through a free Neon Postgres database (`/api/sync`). Every change is sent record by record and other people's changes arrive within a few seconds. Permission checks run in the app (only an event's organiser manages it; proposals are visible only to their writer and recipient; attendee lists only to the organiser and moderators). Drafts, saved items, the passport and points stay in the browser. A badge in the top bar shows **Shared** or **This device only**; offline changes are queued and sent when the connection returns. |
| Event chat | **Shared across devices**, refreshed every few seconds (polling, not a push connection). Always anonymous: a different nickname per event for everyone except the organiser, who is shown as Organiser. Per-event nicknames, phone numbers, emails and abusive language refused (in the app and again on the server), report, block, organiser hide, moderator review. No sample conversations. |
| Event Co-Pilot | **Free demo mode**: local rules in the browser, labelled as not from an AI model. Every suggestion is editable. |
| Revenue sharing / finances | **Estimates only**, clearly labelled; no money moves |
| Fundraising & support | **Planning and tracking only**: budgets, requests, sponsorship proposals and pledges people agree outside Hayya. Hayya gives no grants, takes no donations and moves no money. Partner businesses are fictional and labelled as demo. |
| Rewards codes | **Demo codes**, not valid at any real business |
| Check-in QR | **Simulated scan** |
| Photo upload (sightings) | Real in-browser compression; stored locally only |
| Persistence | Shared records in Postgres via `/api/sync` (see above); personal items in this browser's localStorage |
| Sharing Circle contributions, interest, moderation | **Simulated** in-browser. Seeded entries are marked *Demo*. Photos and recordings are stored in this browser's IndexedDB only; nothing is uploaded. |
| Automatic moderation checks | **Local rules** (`src/lib/moderation.ts`) for language, harassment, hate, spam, selling, personal details, privacy, media, copyright and historical claims. They only flag; a moderator decides. They do **not** fact-check history. |
| Wildlife companions | **Real 3D, generated in code** (three.js): stylised original characters, not downloaded models. Rendered only on the pages that show them. |
| Arabic | **Whole app translated**, right to left: interface, the seeded demo content (places, events, businesses, products, people, badges, quests, organiser data, notifications, wildlife facts), dates, prices (درهم) and distances. The Arabic for demo content was written ahead of time during development by the AI coding assistant and has **not** been reviewed by a native speaker. Nothing is translated at runtime: content people submit is shown in the language it was written in. Names of real places from OpenStreetMap use their Arabic OSM name where one exists. |
| Read aloud (Roots) | The browser's built-in speech voice, labelled as such; not a recording of anyone |

## Privacy and safety choices

- API keys are only read in `src/lib/ai/live.ts` (`server-only`); the browser calls `/api/ai`.
- Sensitive wildlife (oryx, gazelle, nests…) is snapped to a roughly 5 km grid and shown as a blurred circle. The pre-check also flags phone numbers, links and spam.
- Fictional businesses show an area, never a street address.
- Live location is opt-in (the **Near me** button), kept in memory only, and never sent to a server or stored.
- Personas use initials avatars, not real faces.

## Tests performed

- `npx tsc --noEmit`: passes
- `npm run lint`: passes (0 errors, 0 warnings)
- `npm run build`: passes; 23 routes, dynamic detail pages partially prerendered
- Manual smoke test on the production build: all 20 routes return 200 and unknown routes return 404; journeys A–D completed end to end in Chrome with no console errors; mobile (390px) checked for Discover, Map, Organiser dashboard and Seller studio
- 15 Dec 2026 (minimal home, OpenStreetMap places, full Arabic): `tsc`, `lint` and `build` pass; all 25 routes return 200 on the production build. Every route was loaded in Arabic and its text scanned for leftover English: what remains is people's handles, photographers' names and licences, and OpenStreetMap names that have no Arabic version. English was re-checked and shows no stray Arabic. Checked at 390 px in both languages for horizontal overflow (found and fixed one on the organiser dashboard). Real GPS was **not** tested: the browser's location prompt needs a person to accept it.
- 15 Dec 2026 (shared data): two "devices" (the production build on one port and the dev server on another, so no shared browser storage) used the same database. Layla's RSVP and chat message reached Omar on the other device and his reply came back; a proposal sent by Omar appeared in Fatima's seller studio on the other device and her opening it showed *Viewed* on his; **Reset demo data** reset one device and reloaded the shared data without touching the other; with the network blocked the badge showed *This device only*, the message waited in the queue and was delivered when the connection returned. The server refused a chat message containing a phone number. 26 unit tests pass (5 new for sync and schedules). Test data was deleted from the database afterwards.
- 15 Dec 2026 (event-first redesign): `tsc`, `lint` and `build` pass; `npm test` passes 21 tests (funding maths, permissions, chat nicknames, discovery filters, Co-Pilot rules, proposal drafts, personal-details filter). All 18 main routes return 200 on the production build and the two old organiser routes redirect. Journeys A–E were completed in Chrome at desktop width: RSVP → full → waiting list → cancellation promotes the next person; chat between two tabs as two personas, with a phone number refused, a message reported, the sender blocked and the report removed by the moderator; Co-Pilot → draft → wizard → submit → moderator approval; budget, request and pledge confirmation; proposal sent → viewed → interested → support offered → confirmed; announcement, attendance, feedback and outcome note. Mobile was checked at 390 px (home, Organise, chat) in Arabic. Every new screen's text was scanned for missing Arabic. No console errors on the pages visited.
- 15 Dec 2026 (submission check): `tsc`, `npm run lint`, `npm test` (26/26) and `npm run build` pass. On the production build `/api/sync` answers and `/api/ai` rejects malformed input with 400; the live site returns 200.
- The live-AI path was **not** exercised (no key in the test environment); `/api/ai` reported `live: false` and the demo fallbacks were used.

## Tests performed (17 Dec 2026, accounts, follows, messages)

- `tsc`, `npm run lint`, `npm test` (35/35, 9 new for ids, accounts, follow and message rules, server record checks) and `npm run build` pass.
- In Chrome: create account (empty form errors, then success; the id is a UUID); follow Nakhla Home Bakery (count 1); message refused with a phone number, then sent; second tab as Fatima saw it under Chats → Messages with the sender's name, got *New follower* and *Message from Sara* notifications and replied; the reply reached the first tab. The server stored the profile, follow, thread and messages, and refused a message with a phone number, a malformed follow and a profile named with an email. Hydration checked with no console errors on Home, Organise, Chats and Profile. 390 px: no horizontal overflow on Home, Organise, Chats, a conversation, Profile, a storefront and an organiser profile. Arabic checked on Chats, a conversation and Profile.

## Known limitations

- Accounts are not real accounts: a personal account lives on one device (clearing the browser loses it, and it cannot be used on another device), and the four demo personas are shared by everyone who picks them. The shared data is a public demo world: anyone with the link can read it and post to it. The server limits record size and batch size, rate-limits writes and refuses abusive text and contact details in messages, but permissions (who may manage an event, read a proposal or read a direct message) are enforced in the app, not on the server: direct messages are stored in the shared database like everything else, so anyone reading the raw API could see them. Do not send anything private. Real accounts and server-side permissions are needed before real use.
- Shared data refreshes by polling every 3 seconds while the page is visible (every 30 seconds after 10 idle minutes, paused in background tabs). Two people editing the same record at the same moment: the last write wins.
- The passport, points, saved items, cart and drafts are per browser and shared across personas on one device.
- Server-side model fallbacks (`fallbacks` param) are not enabled; on a refusal or error the app uses the local demo engine instead.
- Many photos are stand-ins (generic scenes from Wikimedia Commons), not the exact place or product named. See `/credits` for authors and licences.
- OpenStreetMap's public tile server is suitable for a prototype only; production would need a tile provider.
- Ghaf Tree uses the **real** date in Asia/Dubai (from the device clock), while the rest of the demo is pinned to `DEMO_NOW`. Story order is fixed, so after 26 days the cycle repeats.
- Ghaf mode and the Sand to Stars journey are generated in code with three.js (MIT): terrain, plants, water and sky. There are no 3D animals; the daily wildlife visitor is a real photo in the Ghaf journal. The sky uses low-precision astronomy for the sun and moon over Al Dhafra (accurate to about a degree) and the device clock in Asia/Dubai; the night chapter time-lapses to 10 pm and says so on screen. The Towns chapter is built in code: the regional map uses approximate coordinates, and each town is a 3D sketch with representative homes and streets and landmarks placed approximately (named only where the app already describes them). It is not a survey or a live digital twin and shows no real-time data. All sound is synthesised with Web Audio (no audio files). Some photos were taken outside the UAE (noted in the app).
- Arabic: user handles (e.g. `omar.makes`), photographers' names, licence names, OpenStreetMap names without an Arabic version, and text people type themselves stay as written. Demo-content translations (`src/lib/i18n/ar-ui.ts`, keyed by the English text) should be reviewed by a native speaker before any real use. If an English demo string is edited without updating its Arabic entry, it shows in English.
- Notifications are per demo role, not per person: only Layla's own contributions notify the member account.
- Media attached to a contribution exists only in the browser that shared it; other devices show "stored on the device it was shared from".
- Companion species status was checked against the UAE National Red List (2019) and IUCN; character shapes are simplified on purpose and are not anatomical models.
- Calendar starts at December 2026 because the demo is pinned to 14 Dec 2026 (`DEMO_NOW` in `src/lib/format.ts`).

## Credits

Fonts: **Dafora** by Slide Shoot Type and **Anallop** by Marvadesign, from dafont.com (`src/app/fonts`). Both are free versions: Dafora is "for personal use only" and Anallop is a demo whose numbers are placeholders (Hayya shows numbers in Dafora instead). Commercial use needs a licence from the designers. Fraunces, Amiri and IBM Plex Sans Arabic: Google Fonts (OFL).

Photos: Wikimedia Commons contributors (CC BY / CC BY-SA / CC0; full list at `/credits`). Map data © OpenStreetMap contributors.
