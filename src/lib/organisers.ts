// Becoming an organiser. Anyone with their own account can plan an event, but only an approved organiser can
// put one on Hayya. A person asks once (one request per account); a moderator approves or declines it.
// Requests are shared through /api/sync so moderators on other devices see them. Pure functions only.
import type { HomeArea } from "./types.ts";
import { isHomeArea } from "./account.ts";
import { hasPersonalInfo } from "./moderation.ts";

export type OrganiserStatus = "Pending" | "Approved" | "Declined";

export interface OrganiserRequest {
  id: string;
  userId: string;
  name: string;
  area: HomeArea;
  /** What they want to organise, in their own words. */
  about: string;
  status: OrganiserStatus;
  at: string;
  reviewedAt?: string;
  /** A short reason a moderator gives when declining. */
  note?: string;
  /** The full application (no contact details: those stay private on the server for real accounts). */
  details?: OrganiserDetails;
}

export interface OrganiserDetails {
  publicName: string;
  emirate: string;
  area: string;
  intro: string;
  experience: string;
  eventTypes: string[];
  why: string;
  supporting: string;
}

const DETAIL_TEXT: [keyof OrganiserDetails, number][] = [["publicName", 40], ["emirate", 40], ["area", 40], ["intro", 600], ["experience", 600], ["why", 600], ["supporting", 600]];

function isValidDetails(d: unknown): d is OrganiserDetails {
  const o = d as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return false;
  if (!Object.keys(o).every((k) => k === "eventTypes" || DETAIL_TEXT.some(([x]) => x === k))) return false;
  if (!DETAIL_TEXT.every(([k, max]) => typeof o[k] === "string" && (o[k] as string).length <= max)) return false;
  return Array.isArray(o.eventTypes) && o.eventTypes.length <= 12 && o.eventTypes.every((t) => typeof t === "string" && t.length <= 40);
}

export const ABOUT_MIN = 20;
export const ABOUT_MAX = 300;
export const NOTE_MAX = 200;

/** One request per person: asking again after a decline replaces the old one. */
export const requestId = (userId: string) => `or-${userId}`;

export type AboutProblem = "short" | "long" | "personal";

/** What is wrong with the "what would you like to organise" text, or null. */
export function checkAbout(text: string): AboutProblem | null {
  const t = text.trim();
  if (t.length < ABOUT_MIN) return "short";
  if (t.length > ABOUT_MAX) return "long";
  if (hasPersonalInfo(t)) return "personal";
  return null;
}

/** The person's request, if they made one. */
export const requestOf = (list: OrganiserRequest[], userId: string | null | undefined) => (userId ? list.find((r) => r.userId === userId) : undefined);

/** Whether this person may put events on Hayya as an organiser. */
export const isApprovedOrganiser = (list: OrganiserRequest[], userId: string | null | undefined) => requestOf(list, userId)?.status === "Approved";

const STATUSES: OrganiserStatus[] = ["Pending", "Approved", "Declined"];
const KEYS = ["id", "userId", "name", "area", "about", "status", "at", "reviewedAt", "note", "details"];

/** A shared request record is well formed (checked by the server before it stores one). */
export function isValidRequest(d: unknown): d is OrganiserRequest {
  const r = d as Partial<OrganiserRequest> | null;
  return (
    !!r &&
    typeof r.userId === "string" &&
    // personal accounts, or the fixed demo personas (u-layla)
    /^u-(?:[0-9a-f-]{36}|[a-z]{2,20})$/.test(r.userId) &&
    r.id === requestId(r.userId) &&
    typeof r.name === "string" &&
    r.name.trim().length >= 2 &&
    r.name.length <= 40 &&
    isHomeArea(r.area) &&
    typeof r.about === "string" &&
    checkAbout(r.about) === null &&
    STATUSES.includes(r.status as OrganiserStatus) &&
    typeof r.at === "string" &&
    (r.reviewedAt === undefined || typeof r.reviewedAt === "string") &&
    (r.note === undefined || (typeof r.note === "string" && r.note.length <= NOTE_MAX)) &&
    (r.details === undefined || isValidDetails(r.details)) &&
    Object.keys(r).every((k) => KEYS.includes(k))
  );
}
