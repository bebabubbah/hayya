import type { AppNotification } from "@/lib/types";

export const notifications: AppNotification[] = [
  { id: "n-1", kind: "idea", title: "A new event idea has been suggested for you", body: "Liwa Winter Night Souq — home-business listings in Liwa are up 38% this season.", href: "/organise?idea=idea-nightsouq", at: "2026-12-14T08:00:00+04:00", read: false, roles: ["organiser"] },
  { id: "n-2", kind: "collab", title: "A local coffee business is interested in your event", body: "Qahwat Al Dhafra Roasters viewed your stargazing night and wants to talk about the dallah station.", href: "/events/ev-stargazing", at: "2026-12-13T18:10:00+04:00", read: false, roles: ["organiser"] },
  { id: "n-3", kind: "collab", title: "Your collaboration request has been accepted", body: "Sahra Gear Co. accepted: 3 telescopes and seating for 60 at the youth rate.", href: "/proposals/c-2", at: "2026-12-03T11:40:00+04:00", read: true, roles: ["organiser"] },
  { id: "n-4", kind: "event", title: "A new exhibition is happening near you", body: "Youth Entrepreneurship Showcase — 12 young founders in Ruwais, 22 Jan.", href: "/events/ev-youthbiz", at: "2026-12-14T07:30:00+04:00", read: false, roles: ["member", "organiser"] },
  { id: "n-5", kind: "stamp", title: "You earned a new passport stamp", body: "Geminids 2026 — a Legendary stamp for watching the meteor shower peak.", href: "/play", at: "2026-12-13T23:30:00+04:00", read: false, roles: ["member", "organiser"] },
  { id: "n-6", kind: "sighting", title: "Your community discovery has been approved", body: "'Double rainbow after the rain' is live on the map and confirmed by 14 people.", href: "/map?sighting=s-rainbow", at: "2026-12-08T16:30:00+04:00", read: true, roles: ["member"] },
  { id: "n-7", kind: "quest", title: "A new weekly challenge is available", body: "Support a home business this week for +100 XP.", href: "/play#quests", at: "2026-12-14T06:00:00+04:00", read: false, roles: ["member", "organiser"] },
  { id: "n-8", kind: "event", title: "Liwa Stargazing Night is this Saturday", body: "87 of 120 spots taken. Clear skies forecast.", href: "/events/ev-stargazing", at: "2026-12-14T09:00:00+04:00", read: false, roles: ["member"] },
  { id: "n-9", kind: "market", title: "Fresh khalas dates are back", body: "Al Wadi Family Farm restocked this season's khalas.", href: "/market/product/pr-dates", at: "2026-12-12T08:30:00+04:00", read: true, roles: ["member"] },
  { id: "n-10", kind: "collab", title: "New collaboration request", body: "Omar Saif invited Nakhla Home Bakery to vend at Liwa Stargazing Night.", href: "/proposals/c-3", at: "2026-12-14T09:30:00+04:00", read: false, roles: ["business"] },
  { id: "n-11", kind: "market", title: "New order request", body: "Layla R. requested 2 × Saffron luqaimat box for collection.", href: "/business#enquiries", at: "2026-12-13T19:42:00+04:00", read: false, roles: ["business"] },
  { id: "n-12", kind: "system", title: "2 sightings awaiting review", body: "One flagged by the AI assistant for a phone number and sensitive wildlife location.", href: "/admin", at: "2026-12-14T09:15:00+04:00", read: false, roles: ["admin"] },
  { id: "n-13", kind: "system", title: "Fundraising proposal submitted", body: "Shade & water stations for Mirfa beach — needs review.", href: "/admin#fundraising", at: "2026-12-12T10:05:00+04:00", read: false, roles: ["admin"] },
  { id: "n-14", kind: "event", title: "Event submitted for review", body: "Al Dhafra Youth 5-a-side Cup by Omar Saif.", href: "/admin#events", at: "2026-12-11T14:00:00+04:00", read: true, roles: ["admin"] },
];
