# Hayya: hackathon context

This file is the hand-over brief for anyone (person or AI assistant) picking up Hayya mid-project. Read it first, then AGENTS.md, README.md and PROJECT_PROGRESS.md. If anything in those conflicts with this file, this file wins. Keep the **Status** section at the bottom up to date after every task.

## The competition
- Tatweer Hackathon Edition 2, Track 2: Community, "From visitors to opportunity". Al Dhafra, Abu Dhabi.
- Challenge: most of the value from visits to Al Dhafra (Liwa Festival etc.) leaves when visitors leave. How can locals turn visits into lasting opportunity?
- Judges want: WHO in Al Dhafra gains, WHAT they gain, and PROOF that it works. They say: pick one group, one problem, build the smallest thing that helps them, prove it works.
- We passed Milestone 3 (pass/fail: working core tested with 2+ real people).
- FINAL SUBMISSION: Sat 19 Dec 2026, 23:59 UAE. Pass/fail. "Working MVP and all proof." Submissions must be in English.
- Judging 21–23 Dec. Top 10 announced 23 Dec. Track 2 demo day 26 Dec in Mezaira'a, Liwa (in person).
- Rules: all code must be written during the hackathon (from 1 Dec). Commit history may be reviewed. Every submission is open sourced. AI tools are allowed.

## Problems found in the audit
1. No proof in the repo: no record of real-user testing, all data is fictional. (The team is handling the testing. EVIDENCE.md comes later.)
2. Too broad: nine products in one app. Judges can't tell who gains.
3. Visitors were missing from the story.
4. First visit forces judges into the 3D Sand to Stars journey.
5. The GitHub repo shows the whole app in one commit on 15 Dec, 7 minutes after "Create Next App". This looks like a code dump.

## The focus (decides every change)
One line: Hayya helps young people in Al Dhafra run events for visitors together with local home businesses, so those businesses meet new customers who keep ordering after the visit.

The loop:
1. A home business sets up a shop (at least 3 products with photos). A moderator approves it. A shop without proper details gets taken down.
2. A young organiser plans an event and asks local businesses (home businesses, farms, shops) to supply or sponsor it.
3. The business agrees, the event is approved and announced, people are notified.
4. Visitors and residents sign up and attend.
5. After the event, visitors keep ordering from those businesses.

Who gains: young organisers (real roles, volunteering, portfolio) and home businesses (customers, orders). Visitors and residents are the audience.
Funding = sponsorship and support from local businesses only, as already built. No money moves through Hayya. No donations, no payments (public fundraising in the UAE normally needs official approval).
Keep (already built, don't expand): the Community/Sharing Circle with the option to stay anonymous, the abuse/indecency filter and moderation warnings.
Everything else (Ghaf Tree, Sand to Stars, companions, Play, Sharing Circle, Live Map, Community) stays in the code but moves out of the way.

## Standing rules
- Everything stays free. No paid APIs or services.
- Ask the owner before: pushing or deploying, resetting or deleting anything in the production database (Neon, via /api/sync), adding any dependency or outside service, rewriting git history (never fake history).
- Commit after EACH task with a clear message. Small, honest commits.
- Don't delete features. Hide them from the main menu.
- Every new or changed text needs its Arabic entry in src/lib/i18n/ar-ui.ts.
- After each part: npx tsc --noEmit, npm run lint, npm test, npm run build. Check 390 px width in English and Arabic.
- App text must be plain and human. No marketing words.
- The owner has ADHD. Replies: short, numbered, what works now, what to click, what is needed from them. No walls of text.

## Task 0: Save context and check history
1. Save this brief as HACKATHON_CONTEXT.md in the repo root and commit it. Keep its "Status" section updated after every task.
2. Run git log on the local folder: number of commits, earliest date, and whether local history is longer than the 2 commits on GitHub (bebabubbah/hayya). Don't push.

## Part 1: Clean up the app (ADHD-simple)
Every page shows its main heading only. Remove every tagline, subtitle, intro paragraph, helper line, explanation and section description.
KEEP only: page headings, section headings where needed, button and field labels, error messages (one short line), consent checkboxes, the small "Demo" tag, "No payment is taken", and photo/OpenStreetMap credits (licences require them).

1. Remove the first-visit redirect to /journey (src/components/discover/DiscoverView.tsx, src/lib/intro.ts). Sand to Stars stays reachable from "More".
2. Main menu: Home, Events, Organise, Marketplace, Chats, Profile. Put Live Map, Community, Ghaf Tree, Sand to Stars, Sharing Circle and Play under one "More" item.
3. Home: the hayya wordmark as the heading, two large buttons, "Run an event" (to /organise) and "Find local makers" (to /marketplace), then one list "This week" with up to 4 event cards. Remove every other home section.
4. Event, product and shop cards: title, date or price, place. Nothing else.
5. Go through every route and strip text as above. Report a short list of what was removed per page.

## Part 2: Shop setup with approval
Right now there's no way to create a shop, and products and order requests stay on one device.
1. "Set up your shop" (linked from Marketplace and Profile): shop name, town (Liwa, Madinat Zayed, Mirfa, Ruwais, Ghayathi, Sila, Delma, Sir Bani Yas), category, products (name, price, photo). Submit stays disabled until there are at least 3 products, each with a photo.
2. There are no real accounts. Create a device owner id in localStorage and add a "My shop" role in the role switcher, so a tester can own their own shop on their own phone.
3. Status: Pending review → Approved / Needs changes / Rejected, with a moderator note. Queue in /admin (reuse moderateListing if it fits). Pending shops are visible only to their owner and moderators. A moderator can take down an approved shop with a reason.
4. Approved shops appear in Marketplace and in the Organise partner directory, so organisers can send them proposals.
5. Shops, products and order requests must sync across devices through /api/sync. The server limits records to 40 KB and refuses embedded files, so photos are the problem. Give the owner the options with trade-offs and ask before choosing. Owner's preference: small compressed thumbnails that fit the limit, if that works.
6. Unit tests: the 3-products-with-photos rule, the status flow, who can see a pending shop.
7. Update the README "What's live, what's simulated" table and PROJECT_PROGRESS.md (dated entry).

## Coming after (don't start yet)
- On each event page, show the local makers at the event, with "Keep ordering after the festival" (order request).
- A small impact screen with real counts from the shared database.
- EVIDENCE.md (real tester results and testable claims) and JUDGES.md (2-minute tour for judges), linked at the top of the README.
- Reset the shared demo data to a clean state before testing and before judging.

## Status
- Concept: locked
- Task 0: done (17 Dec 2026). Local git history = the same 2 commits as GitHub; see notes below.
- Part 1 (replaced 17 Dec by the visual and UX pass: 1 sign-in, 2 homepage, 3 Organise, 4 general cleanup): section 1 sign-in done (17 Dec 2026). Then (17 Dec) a polish pass the owner asked for: one font, personal accounts with permanent ids, follows, resident-to-business messages, chat rules, shared heading styles, home leads with Organise, six-item main menu. Fonts are back to the originals at the owner's request (18 Dec): Manrope for text, Fraunces for headings and the wordmark. Event Co-Pilot fixed (it picked the wrong kind of event). Section 3: Organise hub redesigned (idea box, photo templates); the other Organise pages and section 4 (remaining pages) still have only unified headings and labels
- 18 Dec: final push for submission done in code: Funding and support with a rules-based assistant and request drafting, guided tour and page tips, /about (feasibility), paid AI path removed, README rewritten. Pushed to GitHub. Still to do by the team: deploy to Vercel (not linked to GitHub; `vercel deploy --prod`), add verified user-testing results, record the demo video, submit by 19 Dec 23:59.
- 18 Dec (later): sign-up accepts homes across the UAE (residents and visitors); organisers need a moderator's approval before submitting events (request at sign-up or from Profile, review under Moderation). Deployed to Vercel earlier on 18 Dec; this change needs another deploy.
- Part 2: replaced and done (19 Dec 2026) by the owner's "UAE-wide platform" brief: Hayya covers all 7 emirates (Al Dhafra content kept); real server accounts (resident, business, organiser); business onboarding with private trade licence, at least 4 complete products, and review (Draft → Submitted → Under review → Approved / Changes requested / Rejected) at /admin; business dashboard (/business, products, enquiries); approved storefronts in Marketplace and on the map; 3D Live Map (MapLibre + OpenFreeMap + free terrain); easier sighting location (current location on click, search, drag the pin); sighting pages with Google Maps and Waze links. Not deployed yet: production needs `HAYYA_ADMIN_EMAILS` (and ideally `SESSION_SECRET`) set on Vercel first. New dependencies, added for this brief: `maplibre-gl`, `pg`.
- 19 Dec: role-based redesign done (owner's "Role-based experience, moderation and notification" brief): resident "Become an organiser" application and anonymous "Suggest an idea"; organiser idea feed, dismissible idea box, organiser directory, follows and organiser messages; moderation tabs (overview, businesses with documents, organisers, community, chats with audit log, reports, weekly quests, history); Settings → Notifications per role. Funding removed from moderators. The owner asked for it to be pushed to GitHub and deployed (19 Dec). Production still needs `HAYYA_ADMIN_EMAILS` for anyone to moderate.
- Testers: being booked by the team (target 6: 2 young organisers, 2 home businesses, 1 visitor, 1 spare)

### Notes
- Git history (checked 17 Dec 2026): the local folder has only 2 commits (`55b9aeb` "Initial commit from Create Next App" and `c18f07d` "Prepare Hayya for Track 2 Community submission"), identical to `origin/main`. No older history exists locally. From 17 Dec on, work is committed task by task.
