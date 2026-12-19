// Follows and direct messages: the rules, as pure functions used by the store (which refuses what they refuse),
// by the pages (which hide controls) and by the server (which checks records before storing them).
//
// Messaging rules
// 1. Event chats: everyone except the organiser is always anonymous (a different alias in each event); the
//    organiser is shown as "Organiser". Only people going or on the waiting list, the organiser and moderators open them.
// 2. Direct messages: only a resident (community member) can start one, and only with a local business or an
//    event organiser. Businesses and organisers can reply but cannot write to a resident first.
//    The resident appears by their profile name; the business by its shop name; the organiser by their name.
// 3. Either side can block a conversation; then nobody can send in it until the person who blocked unblocks it.
// 4. Phone numbers, emails and abusive language are refused in the app and again on the server.
// 5. Either side can report a message. Moderators see only reported messages, never whole conversations.
import type { Viewer } from "./events/access.ts";
import type { AppNotification, Role } from "./types.ts";

export type FollowTarget = "business" | "organiser";

export interface Follow {
  id: string;
  followerId: string;
  targetType: FollowTarget;
  targetId: string;
  at: string;
}

export interface DmThread {
  id: string;
  residentId: string;
  targetType: FollowTarget;
  targetId: string;
  at: string;
  lastAt: string;
  /** the person who blocked this conversation, if anyone */
  blockedBy?: string;
}

export interface DmMessage {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  at: string;
  hidden?: boolean;
}

export interface DmReport {
  id: string;
  messageId: string;
  threadId: string;
  reporterId: string;
  reason: string;
  at: string;
  status: "Open" | "Removed" | "Dismissed";
}

/** One follow record per person and target, so following twice changes nothing. */
export const followId = (followerId: string, type: FollowTarget, targetId: string) => `f-${followerId}-${type}-${targetId}`;

/** One conversation per resident and business or organiser. */
export const threadId = (residentId: string, type: FollowTarget, targetId: string) => `dm-${residentId}-${type}-${targetId}`;

/** Is this business or organiser the viewer themself? */
export const isSelf = (v: Viewer, type: FollowTarget, targetId: string) => (type === "business" ? v.businessId === targetId : v.userId === targetId);

/** Anyone signed in can follow a business or organiser, except themself. */
export const canFollow = (v: Viewer, type: FollowTarget, targetId: string) => !isSelf(v, type, targetId);

/**
 * Residents start conversations with businesses and organisers. Organisers can also message other organisers,
 * and moderators can message an organiser. Never with yourself.
 */
export const canStartThread = (v: Viewer, type: FollowTarget, targetId: string) => {
  if (isSelf(v, type, targetId)) return false;
  if (v.role === "member") return true;
  return (v.role === "organiser" || v.role === "admin") && type === "organiser";
};

/** The two people in a conversation: the resident and the business owner or organiser. */
export function isParticipant(v: Viewer, t: Pick<DmThread, "residentId" | "targetType" | "targetId">) {
  if (v.userId === t.residentId) return true;
  return t.targetType === "business" ? !!v.businessId && v.businessId === t.targetId : v.userId === t.targetId;
}

/** Sending needs a participant and an unblocked conversation. */
export const canSend = (v: Viewer, t: DmThread) => isParticipant(v, t) && !t.blockedBy;

/** Only the person who blocked a conversation can unblock it. */
export const canUnblock = (v: Viewer, t: DmThread) => !!t.blockedBy && t.blockedBy === v.userId;

export const MESSAGE_MAX = 1000;

/** Follow records the server accepts. */
export function isValidFollow(f: unknown): f is Follow {
  const r = f as Partial<Follow> | null;
  return (
    !!r &&
    typeof r.followerId === "string" &&
    (r.targetType === "business" || r.targetType === "organiser") &&
    typeof r.targetId === "string" &&
    r.targetId.length <= 60 &&
    r.id === followId(r.followerId, r.targetType, r.targetId) &&
    r.followerId !== r.targetId &&
    typeof r.at === "string"
  );
}

/** Conversation records the server accepts. */
export function isValidThread(t: unknown): t is DmThread {
  const r = t as Partial<DmThread> | null;
  return (
    !!r &&
    typeof r.residentId === "string" &&
    (r.targetType === "business" || r.targetType === "organiser") &&
    typeof r.targetId === "string" &&
    r.id === threadId(r.residentId, r.targetType, r.targetId) &&
    r.residentId !== r.targetId &&
    typeof r.at === "string" &&
    typeof r.lastAt === "string" &&
    (r.blockedBy === undefined || typeof r.blockedBy === "string")
  );
}

/** Message records the server accepts (the text itself is checked separately). */
export function isValidDm(m: unknown): m is DmMessage {
  const r = m as Partial<DmMessage> | null;
  return !!r && typeof r.threadId === "string" && r.threadId.startsWith("dm-") && typeof r.senderId === "string" && typeof r.text === "string" && r.text.trim().length > 0 && r.text.length <= MESSAGE_MAX && typeof r.at === "string";
}

/** Followers of a business or organiser. */
export const followersOf = (follows: Follow[], type: FollowTarget, targetId: string) => follows.filter((f) => f.targetType === type && f.targetId === targetId).map((f) => f.followerId);

/**
 * Notifications are shared records. One addressed to people (userIds) is theirs alone. One addressed to roles goes to
 * the demo persona of that role; someone signed in with their own account sees only what is addressed to them.
 */
export function isMyNotification(n: Pick<AppNotification, "roles" | "userIds">, role: Role, userId: string, ownAccount: boolean) {
  if (n.userIds?.length) return n.userIds.includes(userId);
  return !ownAccount && n.roles.includes(role);
}
