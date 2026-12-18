// Who may see or change what. Pure functions, used by the store (which refuses changes) and by pages (which hide controls).
// In this prototype the signed-in person is the demo persona for the chosen role.

import type { Collaboration, HayyaEvent, Role } from "../types";

export interface Viewer {
  userId: string;
  role: Role;
  /** the business this person runs, if any */
  businessId?: string;
}

/** Organisers manage their own events; moderators (admin) may manage any event. */
/** Putting a new event on Hayya needs an organiser (approved by a moderator), a business or a moderator. Members can still plan and save drafts. */
export const canSubmitEvent = (v: Viewer) => v.role !== "member";

export const canManageEvent = (v: Viewer, e: Pick<HayyaEvent, "organiserId">) => v.role === "admin" || e.organiserId === v.userId;

/** Attendee lists are private: only the event's organiser and moderators see them. */
export const canSeeAttendees = canManageEvent;

/** A proposal is visible to the organiser who wrote it, the business it was sent to (once sent) and moderators. */
export function canViewProposal(v: Viewer, c: Pick<Collaboration, "organiserId" | "businessId" | "status">) {
  if (v.role === "admin" || c.organiserId === v.userId) return true;
  const sentToMe = !!v.businessId && v.businessId === c.businessId;
  return sentToMe && !["Suggested", "Saved", "Draft", "Dismissed"].includes(c.status);
}

/** The receiving business responds; the organiser edits, sends and withdraws. */
export const isProposalRecipient = (v: Viewer, c: Pick<Collaboration, "businessId">) => !!v.businessId && v.businessId === c.businessId;
export const isProposalOwner = (v: Viewer, c: Pick<Collaboration, "organiserId">) => c.organiserId === v.userId;

/** Who can read an event's chat: people registered (going or waitlisted), the organiser, moderators. */
export function canJoinChat(v: Viewer, e: Pick<HayyaEvent, "organiserId" | "status">, registered: boolean) {
  if (e.status !== "Published" && e.status !== "Completed") return canManageEvent(v, e);
  return registered || canManageEvent(v, e);
}

/** Publicly listed events (discovery, map). Drafts, pending and rejected events stay private to their organiser. */
export const isPublic = (e: Pick<HayyaEvent, "status">) => e.status === "Published" || e.status === "Completed";
