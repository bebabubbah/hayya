// Demo data for the organiser tools (budgets, support requests, registrations, announcements).
// It belongs to the fictional demo personas and fictional demo businesses, and is labelled as demo data in the app.
// Prices are the organiser's own estimates, not supplier quotations. There are no seeded chat messages:
// event chats start empty and fill only with messages written in this app.

import type { Announcement, BudgetItem, Commitment, EventDraft, HayyaEvent, Registration, SupportRequest } from "@/lib/types";

export const seedBudget: BudgetItem[] = [
  { id: "bi-1", eventId: "ev-stargazing", category: "Equipment", name: "Majlis seating and rugs", unitCost: 900, qty: 1, notes: "Seating for about 60", priceStatus: "Estimated" },
  { id: "bi-2", eventId: "ev-stargazing", category: "Equipment", name: "Telescope hire", unitCost: 250, qty: 3, notes: "", priceStatus: "Estimated" },
  { id: "bi-3", eventId: "ev-stargazing", category: "Food and refreshments", name: "Qahwa and dates", unitCost: 600, qty: 1, notes: "For about 120 guests", priceStatus: "Estimated" },
  { id: "bi-4", eventId: "ev-stargazing", category: "Marketing and printing", name: "Posters and printed star maps", unitCost: 250, qty: 1, notes: "", priceStatus: "Confirmed" },
  { id: "bi-5", eventId: "ev-stargazing", category: "Transportation", name: "Minibus from Mezaira'a", unitCost: 700, qty: 1, notes: "Two trips", priceStatus: "Estimated" },
  { id: "bi-6", eventId: "ev-stargazing", category: "Accessibility", name: "Lit, step-free walkway", unitCost: 300, qty: 1, notes: "", priceStatus: "Estimated" },
  { id: "bi-7", eventId: "ev-stargazing", category: "Other", name: "Contingency", unitCost: 200, qty: 1, notes: "", priceStatus: "Estimated" },
];

export const seedRequests: SupportRequest[] = [
  { id: "sr-1", eventId: "ev-stargazing", kind: "Transportation", what: "Minibus for 25 people", why: "So people from Mezaira'a without a 4x4 can reach the dunes", qty: 1, neededBy: "2026-12-19", preference: "In-kind", value: 700, status: "Open", createdAt: "2026-12-05T10:00:00+04:00" },
  { id: "sr-2", eventId: "ev-stargazing", kind: "Volunteers", what: "Two volunteers with first-aid training", why: "To cover the welcome area and the viewing area", qty: 2, neededBy: "2026-12-19", preference: "In-kind", value: 0, status: "Open", createdAt: "2026-12-05T10:05:00+04:00" },
  { id: "sr-3", eventId: "ev-stargazing", kind: "Accessibility", what: "Lighting for a step-free walkway", why: "So wheelchair users and older guests can reach the seating safely", qty: 1, neededBy: "2026-12-18", preference: "Either", value: 300, status: "Open", createdAt: "2026-12-06T09:00:00+04:00" },
];

/** In-kind support from the two collaborations the demo businesses accepted (values are the organiser's estimates). */
export const seedCommitments: Commitment[] = [
  { id: "cm-1", eventId: "ev-stargazing", from: "Qahwat Al Dhafra Roasters", businessId: "b-qahwa", type: "In-kind", description: "Qahwa and dates for 120 guests", value: 600, status: "Confirmed", collabId: "c-1", at: "2026-12-02T15:12:00+04:00" },
  { id: "cm-2", eventId: "ev-stargazing", from: "Sahra Gear Co.", businessId: "b-sahra", type: "In-kind", description: "3 telescopes and seating for 60", value: 750, status: "Confirmed", collabId: "c-2", at: "2026-12-03T11:40:00+04:00" },
];

export const seedRegistrations: Registration[] = [
  { id: "rg-1", eventId: "ev-heritage", userId: "u-layla", at: "2026-12-10T18:00:00+04:00", status: "Going" },
  ...["u-reem", "u-khalid", "u-hessa", "u-maryam", "u-zayed", "u-saeed"].map((userId, i) => ({ id: `rg-s${i}`, eventId: "ev-stargazing", userId, at: `2026-12-0${i + 3}T19:00:00+04:00`, status: "Going" as const })),
  { id: "rg-g1", eventId: "ev-geminids", userId: "u-layla", at: "2026-12-08T18:00:00+04:00", status: "Going", attended: true },
];

export const seedAnnouncements: Announcement[] = [
  { id: "an-1", eventId: "ev-stargazing", authorId: "u-omar", text: "Bring a warm layer: it gets cold on the dunes after 9pm. The minibus leaves Mezaira'a at 6:30pm.", at: "2026-12-12T17:00:00+04:00" },
];

/** The old "Winter Night Souq" draft event becomes an unfinished draft in the creation workflow. */
export function draftFromEvent(e: HayyaEvent, ownerId: string, step = 0): EventDraft {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date(e.start));
  const hm = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
  return {
    id: `dr-${e.id}`,
    ownerId,
    step,
    updatedAt: e.updatedAt ?? "2026-12-11T20:00:00+04:00",
    eventId: e.status === "Draft" ? undefined : e.id,
    form: {
      title: e.title.replace(/\s*\(draft\)$/i, ""),
      summary: e.summary,
      description: e.description,
      category: e.category,
      image: e.image,
      language: e.language ?? "Arabic and English",
      organiserName: "",
      organiserNote: "",
      date: day,
      start: hm(e.start),
      end: hm(e.end),
      format: e.format ?? "In person",
      venue: e.venue === "To be confirmed" ? "" : e.venue,
      placeId: e.placeId ?? "",
      area: e.area,
      coords: e.venue === "To be confirmed" ? null : e.coords,
      onlineLink: e.onlineLink ?? "",
      capacity: e.capacity,
      price: e.price,
      rsvpRequired: e.rsvpRequired ?? true,
      waitlist: e.waitlist ?? false,
      registrationCloses: e.registrationCloses ?? "",
      requirements: e.requirements ?? "",
      familyFriendly: e.familyFriendly,
      accessibility: e.accessibility,
      needs: e.needs ?? [],
      needsNote: "",
    },
  };
}
