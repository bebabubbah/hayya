// Rules for roles, shared by the server (which enforces them) and the app (which explains them).
// Pure: no database, no browser. Relative imports with extensions so Node's test runner can load it.

import { EMIRATE_IDS, isAreaOf, isEmirate } from "../data/uae.ts";
import { autoCheck, hasPersonalInfo } from "./moderation.ts";
import type { EventCategory } from "./types.ts";
import { createCategories } from "./events/categories.ts";

export type PlatformRole = "resident" | "organiser" | "business" | "moderator";

// ── Review workflow (organiser applications; the same steps as business applications) ──────────

export type ReviewStatus = "draft" | "submitted" | "under_review" | "approved" | "changes_requested" | "rejected";
export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  approved: "Approved",
  changes_requested: "Changes requested",
  rejected: "Rejected",
};
export type ReviewAction = "start_review" | "approve" | "request_changes" | "reject";

const NEXT: Record<ReviewAction, { from: ReviewStatus[]; to: ReviewStatus; needsNote: boolean }> = {
  start_review: { from: ["submitted"], to: "under_review", needsNote: false },
  approve: { from: ["submitted", "under_review"], to: "approved", needsNote: false },
  request_changes: { from: ["submitted", "under_review"], to: "changes_requested", needsNote: true },
  reject: { from: ["submitted", "under_review", "approved"], to: "rejected", needsNote: true },
};

/** Where a moderator's decision leads, or why it can't be made. */
export function reviewTransition(from: ReviewStatus, action: ReviewAction, note: string): { ok: true; to: ReviewStatus } | { ok: false; error: string } {
  const rule = NEXT[action];
  if (!rule) return { ok: false, error: "Unknown action." };
  if (!rule.from.includes(from)) return { ok: false, error: `This application is ${REVIEW_LABEL[from].toLowerCase()}, so that isn't possible.` };
  if (rule.needsNote && note.trim().length < 5) return { ok: false, error: "Write a short reason (at least a few words) so the person knows what to do next." };
  return { ok: true, to: rule.to };
}

/** The applicant can edit and (re)submit only before a moderator has it, or after they replied. */
export const canApplicantEdit = (s: ReviewStatus | null) => s === null || s === "draft" || s === "changes_requested" || s === "rejected";

// ── Organiser application ─────────────────────────────

/** The same categories organisers use when they create an event. */
export const ORGANISER_EVENT_TYPES: EventCategory[] = createCategories;

export interface OrganiserApplication {
  publicName: string;
  contactEmail: string;
  contactPhone: string;
  emirate: string;
  area: string;
  intro: string;
  experience: string;
  eventTypes: string[];
  why: string;
  supporting: string;
}

export const emptyOrganiserApplication = (): OrganiserApplication => ({ publicName: "", contactEmail: "", contactPhone: "", emirate: "", area: "", intro: "", experience: "", eventTypes: [], why: "", supporting: "" });

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export function normaliseOrganiserApplication(i: unknown): OrganiserApplication {
  const o = (i ?? {}) as Record<string, unknown>;
  return {
    publicName: line(o.publicName, 40),
    contactEmail: line(o.contactEmail, 120).toLowerCase(),
    contactPhone: line(o.contactPhone, 20),
    emirate: isEmirate(o.emirate) ? o.emirate : "",
    area: line(o.area, 40),
    intro: str(o.intro, 600),
    experience: str(o.experience, 600),
    eventTypes: Array.isArray(o.eventTypes) ? [...new Set(o.eventTypes.filter((x): x is string => typeof x === "string" && (ORGANISER_EVENT_TYPES as string[]).includes(x)))] : [],
    why: str(o.why, 600),
    supporting: str(o.supporting, 600),
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const rude = (t: string) => autoCheck({ title: "", description: t, hasPhoto: false, hasAudio: false }).some((f) => f === "language" || f === "harassment" || f === "hate");

/** Field problems; empty when the application can be submitted. */
export function organiserProblems(a: OrganiserApplication): Record<string, string> {
  const e: Record<string, string> = {};
  if (a.publicName.length < 2) e.publicName = "Enter the name people will see on your events.";
  else if (hasPersonalInfo(a.publicName) || /@|https?:/i.test(a.publicName)) e.publicName = "Leave contact details out of your public name.";
  if (!EMAIL.test(a.contactEmail)) e.contactEmail = "Enter an email moderators can reach you on.";
  if (a.contactPhone && !/^(?:\+971|00971|0)\d{8,9}$/.test(a.contactPhone.replace(/[\s-]/g, ""))) e.contactPhone = "Enter a UAE number, like 050 123 4567, or leave it empty.";
  if (!a.emirate) e.emirate = "Choose your emirate.";
  else if (!isAreaOf(a.emirate as (typeof EMIRATE_IDS)[number], a.area)) e.area = "Choose your city or area.";
  if (a.intro.length < 40) e.intro = "Introduce yourself in at least 40 characters.";
  if (!a.eventTypes.length) e.eventTypes = "Choose at least one kind of event.";
  if (a.why.length < 40) e.why = "Tell us why in at least 40 characters.";
  for (const k of ["intro", "experience", "why", "supporting"] as const) {
    if (!e[k] && a[k] && hasPersonalInfo(a[k])) e[k] = "Keep phone numbers and emails in the contact fields only.";
    else if (!e[k] && a[k] && rude(a[k])) e[k] = "Please keep it respectful.";
  }
  return e;
}

// ── Anonymous event ideas ─────────────────────────────

export type IdeaStatus = "pending" | "approved" | "rejected" | "removed";
export const IDEA_STATUS_LABEL: Record<IdeaStatus, string> = { pending: "Waiting for a moderator", approved: "Visible to organisers", rejected: "Not published", removed: "Removed" };

export interface IdeaInput {
  title: string;
  description: string;
  emirate: string;
  area: string;
  category: string;
  details: string;
}

export const IDEA_CATEGORIES: string[] = ORGANISER_EVENT_TYPES;

export function checkIdea(i: unknown): { ok: true; value: IdeaInput } | { ok: false; errors: Record<string, string> } {
  const o = (i ?? {}) as Record<string, unknown>;
  const v: IdeaInput = {
    title: line(o.title, 80),
    description: str(o.description, 800),
    emirate: isEmirate(o.emirate) ? o.emirate : "",
    area: line(o.area, 40),
    category: typeof o.category === "string" && IDEA_CATEGORIES.includes(o.category) ? o.category : "",
    details: str(o.details, 400),
  };
  const e: Record<string, string> = {};
  if (v.title.length < 6) e.title = "Give the idea a short title (at least 6 characters).";
  if (v.description.length < 20) e.description = "Describe the idea in at least 20 characters.";
  if (!v.emirate) e.emirate = "Choose an emirate.";
  else if (v.area && !isAreaOf(v.emirate as (typeof EMIRATE_IDS)[number], v.area)) e.area = "Choose an area in that emirate, or leave it empty.";
  if (!v.category) e.category = "Choose a category.";
  for (const k of ["title", "description", "details"] as const) {
    if (e[k] || !v[k]) continue;
    // ideas are anonymous: anything that identifies someone is refused
    if (hasPersonalInfo(v[k]) || /https?:|www\.|@\w/i.test(v[k])) e[k] = "Ideas are anonymous: leave out names of accounts, phone numbers, emails and links.";
    else if (rude(v[k])) e[k] = "Please keep it respectful.";
  }
  return Object.keys(e).length ? { ok: false, errors: e } : { ok: true, value: v };
}

// ── Weekly quests managed by moderators ───────────────

/** What a quest can ask people to do: each maps to an activity Play already tracks on the device. */
export const QUEST_ACTIVITIES = {
  businesses: { label: "Open business storefronts", tracker: "q-biz", action: "Browse marketplace", href: "/market", glyph: "Store" },
  events: { label: "Attend events (RSVP and check in)", tracker: "q-event", action: "Find an event", href: "/events", glyph: "Ticket" },
  culture: { label: "Save heritage places", tracker: "q-culture", action: "Open the map", href: "/map?filter=heritage", glyph: "Landmark" },
  home: { label: "Send order requests to home businesses", tracker: "q-home", action: "Shop home businesses", href: "/market?home=1", glyph: "Home" },
  sightings: { label: "Share sightings", tracker: "q-sighting", action: "Add a sighting", href: "/map?submit=1", glyph: "Camera" },
  places: { label: "Save new places", tracker: "q-new", action: "Discover places", href: "/", glyph: "Compass" },
  ghaf: { label: "Read Ghaf stories", tracker: "q-ghaf-stories", action: "Open the archive", href: "/ghaf/journal#archive", glyph: "BookOpen" },
  wildlife: { label: "Meet wildlife visitors in the Ghaf journal", tracker: "q-wildlife", action: "See today's visitor", href: "/ghaf/journal", glyph: "PawPrint" },
  memories: { label: "Share a memory", tracker: "q-memory", action: "Share a memory", href: "/ghaf/journal?share=1#memories", glyph: "Feather" },
  invite: { label: "Share an event with a friend", tracker: "q-invite", action: "Share an event", href: "/events", glyph: "Send" },
} as const;
export type QuestActivity = keyof typeof QUEST_ACTIVITIES;
export const QUEST_ACTIVITY_IDS = Object.keys(QUEST_ACTIVITIES) as QuestActivity[];

export type QuestStatus = "draft" | "published" | "archived";

export interface QuestInput {
  title: string;
  description: string;
  activity: QuestActivity;
  target: number;
  points: number;
  startsOn: string;
  endsOn: string;
}

export interface QuestLike extends QuestInput {
  id: string;
  status: QuestStatus;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const validDay = (d: string) => DAY.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const overlaps = (a: QuestInput, b: QuestInput) => a.startsOn <= b.endsOn && b.startsOn <= a.endsOn;

/**
 * Checks a quest. `others` are the existing quests; a published quest may not share its title, or its activity,
 * with another published quest running at the same time.
 */
export function checkQuest(i: unknown, others: QuestLike[], publishing: boolean, selfId?: string): { ok: true; value: QuestInput } | { ok: false; errors: Record<string, string> } {
  const o = (i ?? {}) as Record<string, unknown>;
  const v: QuestInput = {
    title: line(o.title, 60),
    description: str(o.description, 200),
    activity: (QUEST_ACTIVITY_IDS as string[]).includes(o.activity as string) ? (o.activity as QuestActivity) : ("" as QuestActivity),
    target: Math.round(Number(o.target)),
    points: Math.round(Number(o.points)),
    startsOn: line(o.startsOn, 10),
    endsOn: line(o.endsOn, 10),
  };
  const e: Record<string, string> = {};
  if (v.title.length < 4) e.title = "Enter a title (at least 4 characters).";
  if (v.description.length < 10) e.description = "Describe what people do (at least 10 characters).";
  if (!v.activity) e.activity = "Choose what the quest counts.";
  if (!Number.isFinite(v.target) || v.target < 1 || v.target > 20) e.target = "Choose how many times: 1 to 20.";
  if (!Number.isFinite(v.points) || v.points < 10 || v.points > 500) e.points = "Points must be between 10 and 500.";
  if (!validDay(v.startsOn)) e.startsOn = "Choose a start date.";
  if (!validDay(v.endsOn)) e.endsOn = "Choose an end date.";
  if (!e.startsOn && !e.endsOn) {
    if (v.endsOn < v.startsOn) e.endsOn = "The end date must be on or after the start date.";
    else if ((Date.parse(v.endsOn) - Date.parse(v.startsOn)) / 86_400_000 > 30) e.endsOn = "Keep a quest to 31 days or fewer.";
  }
  if (publishing && !Object.keys(e).length) {
    for (const q of others) {
      if (q.id === selfId || q.status !== "published" || !overlaps(v, q)) continue;
      if (q.title.toLowerCase() === v.title.toLowerCase()) e.title = "Another published quest with this title runs at the same time.";
      else if (q.activity === v.activity) e.activity = `"${q.title}" already counts this activity at the same time.`;
    }
  }
  return Object.keys(e).length ? { ok: false, errors: e } : { ok: true, value: v };
}

/** Running on this calendar day (YYYY-MM-DD, Asia/Dubai). */
export const questActive = (q: Pick<QuestLike, "status" | "startsOn" | "endsOn">, today: string) => q.status === "published" && q.startsOn <= today && today <= q.endsOn;

// ── Notification preferences ──────────────────────────

export interface NotificationCategory {
  id: string;
  label: string;
  hint?: string;
  /** On for new accounts. */
  on: boolean;
}

/**
 * The categories each role can switch. Only categories that something in Hayya actually sends are listed.
 * In-app is the only channel Hayya has, so there is one switch per category.
 */
export const NOTIFICATION_CATEGORIES: Record<PlatformRole, NotificationCategory[]> = {
  resident: [
    { id: "events_joined", label: "Updates to events you joined", hint: "Changes, cancellations and announcements.", on: true },
    { id: "events_new", label: "New events and community news", on: true },
    { id: "sightings_new", label: "New community sightings", hint: "When a sighting is published on the map.", on: false },
    { id: "my_submissions", label: "Decisions on what you shared", hint: "Sightings, ideas, memories and Sharing Circle offers.", on: true },
    { id: "messages", label: "New messages", on: true },
    { id: "orders", label: "Replies to your orders and questions", on: true },
    { id: "passport", label: "Passport stamps and quests", on: true },
    { id: "organiser_application", label: "Your organiser application", on: true },
  ],
  organiser: [
    { id: "registrations", label: "Registrations and event updates", hint: "RSVPs, waiting lists and changes to your events.", on: true },
    { id: "ideas_new", label: "New ideas from the community", on: true },
    { id: "organiser_messages", label: "Messages from other organisers", on: true },
    { id: "followers", label: "New followers", on: true },
    { id: "collab_requests", label: "Collaboration, sponsorship and resource replies", on: true },
    { id: "moderator_decisions", label: "Moderator decisions and requests", hint: "Approvals, requested changes and messages from moderators.", on: true },
  ],
  business: [
    { id: "enquiries", label: "Customer questions", on: true },
    { id: "order_requests", label: "Order requests", on: true },
    { id: "collab_requests", label: "Collaboration and sponsorship enquiries", hint: "From organisers and the community.", on: true },
    { id: "listing_status", label: "Listing approval updates", hint: "Including requests for more documents.", on: true },
    { id: "messages", label: "New messages", on: true },
  ],
  moderator: [
    { id: "business_applications", label: "New and updated business applications", hint: "Including new verification documents.", on: true },
    { id: "organiser_applications", label: "New organiser applications", on: true },
    { id: "sighting_submissions", label: "New community sightings to review", on: true },
    { id: "idea_submissions", label: "New event ideas to review", on: true },
    { id: "sharing_submissions", label: "New Sharing Circle offers", on: true },
    { id: "ghaf_submissions", label: "New Ghaf Tree memories", on: true },
    { id: "event_submissions", label: "Events submitted for publishing", on: true },
    { id: "reported_content", label: "Reported content and users", on: true },
    { id: "reported_chats", label: "Reported chats and messages", on: true },
  ],
};

export type Prefs = Record<string, boolean>;

/** A role's full set of switches: stored choices over the defaults; unknown keys are dropped. */
export function prefsFor(role: PlatformRole, stored: unknown): Prefs {
  const s = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  return Object.fromEntries(NOTIFICATION_CATEGORIES[role].map((c) => [c.id, typeof s[c.id] === "boolean" ? (s[c.id] as boolean) : c.on]));
}

export const isCategory = (role: PlatformRole, id: string) => NOTIFICATION_CATEGORIES[role].some((c) => c.id === id);

/**
 * Which switch covers a notification from the on-device demo world, by its kind and link.
 * Returns null for notices that are always shown (none are hidden that the person can't switch).
 */
export function localCategory(role: PlatformRole, kind: string, href: string): string | null {
  if (role === "moderator") {
    if (href.includes("businesses") || href.includes("listings")) return "business_applications";
    if (href.includes("tab=ideas")) return "idea_submissions";
    if (href.includes("tab=sightings")) return "sighting_submissions";
    if (href.includes("sharing")) return "sharing_submissions";
    if (href.includes("memories")) return "ghaf_submissions";
    if (href.includes("chat")) return "reported_chats";
    if (href.includes("events")) return "event_submissions";
    if (href.includes("organisers")) return "organiser_applications";
    if (kind === "sighting" || href === "/admin") return "sighting_submissions";
    return "reported_content";
  }
  if (role === "organiser") return kind === "collab" ? "collab_requests" : kind === "idea" ? "ideas_new" : kind === "event" ? "registrations" : kind === "system" ? "moderator_decisions" : null;
  if (role === "business") return kind === "collab" ? "collab_requests" : kind === "market" ? "order_requests" : kind === "system" ? "listing_status" : null;
  if (href.includes("new=1") && kind === "sighting") return "sightings_new";
  return kind === "event" ? (href.startsWith("/events/") ? "events_joined" : "events_new") : kind === "sighting" ? "my_submissions" : kind === "market" ? "orders" : kind === "stamp" || kind === "quest" ? "passport" : kind === "idea" ? "events_new" : null;
}

// ── Chats ─────────────────────────────────────────────

export const MESSAGE_LIMIT = 1000;

/** Why a message can't be sent, or null. Official moderator messages skip the personal-details rule. */
export function messageProblem(text: string, official = false): string | null {
  const t = text.trim();
  if (!t) return "Write a message first.";
  if (t.length > MESSAGE_LIMIT) return `Keep messages under ${MESSAGE_LIMIT} characters.`;
  if (!official && hasPersonalInfo(t)) return "For everyone's safety, phone numbers and emails can't be shared in chats.";
  if (!official && rude(t)) return "Please keep messages respectful.";
  return null;
}

export const REPORT_REASONS = ["Harassment or bullying", "Hate or discrimination", "Spam or scam", "Sharing personal details", "Inappropriate content", "Something else"];
