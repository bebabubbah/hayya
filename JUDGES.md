# Hayya: notes for the judges

Hayya (هيّا) is a community app for Al Dhafra, built for Track 2: Community. It works in English and Arabic. Residents find events and local places. Young people turn an idea into a planned event. Organisers find real funding sources. A moderator keeps it safe.

- **Live app:** https://hayya-tau.vercel.app
- **Code:** this repository, branch `main`
- **Fastest way in:** open the live app and pick a demo person on the sign-in screen. Any password works for the demo accounts.

| Demo person | Role | Start here |
|---|---|---|
| Layla | Resident | Home → an event → RSVP → event chat |
| Omar | Organiser | Organise → type an idea → Start organising; then Funding and support |
| Fatima | Home business | Seller studio: products, enquiries, collaboration requests |
| Aisha | Moderator | Moderation: listings, organiser requests, sightings, chats, reports, quests |

## 1. Photos of the system working

Hayya is software only; there is no hardware. These screenshots come from the production build of this repository, taken on 19 Dec 2026.

| | |
|---|---|
| ![Home, resident](docs/screenshots/01-home-resident.jpg) | ![Event page](docs/screenshots/02-event-page.jpg) |
| ![Organise](docs/screenshots/04-organise.jpg) | ![Event chat](docs/screenshots/09-event-chat.jpg) |
| ![Ghaf journal](docs/screenshots/10-ghaf-journal.jpg) | |

![Live map](docs/screenshots/03-live-map.jpg)
![Funding assistant](docs/screenshots/05-funding-assistant.jpg)
![Event workspace](docs/screenshots/06-event-workspace.jpg)
![Business studio](docs/screenshots/07-business-studio.jpg)
![Moderation](docs/screenshots/08-moderation.jpg)

## 2. How it works

```mermaid
flowchart LR
  subgraph Browser["Browser (Next.js client, English and Arabic)"]
    UI["Pages and components<br/>src/app, src/components"]
    Store["App state (zustand)<br/>src/store, saved in localStorage"]
    Rules["Local rules: Co-Pilot, funding match,<br/>moderation checks, Ghaf schedule<br/>src/lib"]
    UI <--> Store
    UI --> Rules
  end

  subgraph Server["Next.js server routes (Vercel)"]
    Sync["/api/sync<br/>shared demo world"]
    API["/api/auth, /api/business, /api/ideas,<br/>/api/organisers, /api/reports, /api/quests,<br/>/api/sightings, /api/notifications …"]
    Geo["/api/geocode<br/>UAE-only place search"]
  end

  DB[("Postgres (Neon)<br/>hayya_records + 21 tables")]

  Store <-- "record-by-record changes, polled every few seconds" --> Sync
  UI <-- "signed-in requests, server checks permissions" --> API
  Sync <--> DB
  API <--> DB
  UI --> Geo --> OSMN["OpenStreetMap Nominatim"]

  Static["Static data in the repo<br/>places JSON, funding list, events, stories"] --> UI
  Tiles["Map tiles: OpenFreeMap, Esri imagery,<br/>AWS terrain (free, no key)"] --> UI
```

**How the data is structured**

- **Shared demo world** (`src/lib/sync`): one table, `hayya_records`, holds one row per record. Each row has a collection, an id, the data as JSON and a sequence number. The collections are events, registrations, announcements, chat, chat reports, collaborations, commitments, budget items, support requests, feedback, notifications, profiles, follows, message threads, messages and organiser requests. Each browser sends only the records it changed and pulls everything newer than its last sequence number. Changes made offline wait in a queue.
- **Real accounts** (`src/lib/server`): separate tables for accounts, businesses, products, trade licence files, enquiries, ideas, organiser applications, conversations and messages, reports, quests, sightings, notification settings, moderation history and an audit log. The server checks who may read or change each row.
- **Static data** (`src/data`, `public/data`): places, events, the funding list, Ghaf stories and wildlife, all in typed TypeScript or JSON.

## 3. Technical notes

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zustand, zod, MapLibre GL, three.js and Postgres (Neon).

**Run it**

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # 82 unit tests (Node test runner)
npm run build && npm start   # production build
```

No setup is needed. Without `DATABASE_URL`, everything runs in the browser. With it, data is shared across devices and real accounts work. `.env.example` lists the optional settings. There are no API keys and no paid services.

**Checks before submission (19 Dec 2026):** `npx tsc --noEmit`, `npm run lint`, `npm test` (82 passing) and `npm run build` all pass. Every page was opened for all four roles at phone width (390 px), with no page errors and no sideways scrolling. The main flows were also checked in Arabic and at desktop width.

**Where things are**

| Folder | What's there |
|---|---|
| `src/app` | Pages and server routes (`src/app/api`) |
| `src/components` | Features: discover, events, map, organise, chat, business, admin, ghaf, journey |
| `src/store` | App state and actions (`useHayya.ts`, slices) |
| `src/lib` | Rules and logic: funding, Co-Pilot, moderation, sync, roles, sightings |
| `src/data` | Places, events, funding list, stories, sample data |
| `tests` | Unit tests |
| `scripts/refresh-al-dhafra-places.mjs` | Refreshes the places list from OpenStreetMap and Wikidata |

## 4. What is new

- **Funding assistant without an AI model** (`src/lib/funding.ts`, `src/data/funding.ts`). It matches an idea or an event's own budget to 14 real support sources. It says whether a young person can apply alone or needs a licensed partner. Then it drafts a request using only the organiser's own figures. You can see it on Organise → Funding and support, or in an event's Budget and support tab.
- **Event Co-Pilot reads English and Arabic ideas** (`src/lib/ai/copilot.ts`). It weighs every theme in the idea and recognises Al Dhafra town names. Everything runs locally: no API key, no cost, and it works offline.
- **The Ghaf Tree** (`src/lib/ghafSchedule.ts`, `src/components/ghaf`). One local story falls from a 3D ghaf tree each day. Everyone sees the same leaf on the same day, without a server. A seeded shuffle runs on the Asia/Dubai date.
- **Safe sharing for wildlife and people:**
  - **Sightings** (`src/lib/sightingRules.ts`): sensitive wildlife sightings are moved to an area about 5 km across.
  - **Event chats** (`src/lib/events/alias.ts`): each person gets a different nickname in every event chat.
  - **Moderation checks** (`src/lib/moderation.ts`): phone numbers, emails and abusive text are refused, in the browser and again on the server.
- **Record-level sync with an offline queue** (`src/lib/sync`). This shares one demo world between every device on a free database tier.
- **Built in code, with no 3D model files:**
  - **Sand to Stars** (`src/components/journey`): a 3D journey through Al Dhafra's landscapes and towns, generated with three.js.
  - **The sky:** follows the real sun and moon over the region.
  - **The sound:** made with Web Audio.

## 5. What is real and what is sample data

| Part | Status |
|---|---|
| Live app, pages, map, filters, search | **Live** |
| Places on the map (cafés, restaurants, groceries, mosques, parks, beaches, hotels, attractions…) | **Real data**: 659 places from OpenStreetMap (ODbL) and Wikidata (CC0), saved as a snapshot on 19 Dec 2026. Opening hours are as mapped and not verified. |
| Funding organisations | **Real organisations**, taken from their official websites on 18 Dec 2026, with links. Hayya has no partnership with any of them, and nothing is sent to them. |
| Account sign-up and sign-in | **Live**: real accounts on the server, with scrypt-hashed passwords and a signed cookie |
| Demo people (Layla, Omar, Fatima, Aisha and others) | **Sample**: fictional people. The demo accounts accept any password. |
| Events, businesses, products, chats, messages, ideas, organiser requests, quests, Ghaf memories | **Sample data** written for the demo. It is shared between devices, and people can add to it. |
| Moderation | **Sample**: shown with the demo moderator Aisha. The server-side moderation for real accounts is built and tested (README, 19 Dec), but no real moderator account is set up on the live site. |
| Co-Pilot, funding matches, listing assistant, moderation flags | **Local rules**: these are not an AI model. Every suggestion can be edited. |
| Orders, payments, sponsorship money | **Simulated**: a request reaches the seller, and nothing is charged. Hayya never moves money. |
| Check-in QR, reward codes | **Simulated** |
| Your location ("Near me") | **Live**, only after you allow it. It stays on your device and is never sent or saved. |
| Dates | The demo is fixed at 14 Dec 2026, so events stay upcoming. The Ghaf Tree uses the real date. |
| Photos | Many are stand-ins from Wikimedia Commons. Authors and licences are on `/credits`. |
| Arabic | The whole interface and the sample content. It has not yet been checked by a native speaker. |

The README has the full list of user journeys, every test round and the known limitations.
