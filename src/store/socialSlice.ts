// People: public profiles of personal accounts, follows and direct messages.
// Every action checks the rules in lib/social.ts against the signed-in person and refuses otherwise.
// All five collections are shared through /api/sync, where the server checks each record again.

import type { AppNotification, Role } from "@/lib/types";
import { autoCheck, hasPersonalInfo } from "@/lib/moderation";
import { newId } from "@/lib/ids";
import type { PublicProfile } from "@/lib/account";
import { ABOUT_MAX, checkAbout, NOTE_MAX, requestId, requestOf, type AboutProblem, type OrganiserDetails, type OrganiserRequest } from "@/lib/organisers";
import { organiserProblems, type OrganiserApplication } from "@/lib/roles";
import { isHomeArea } from "@/lib/account";
import type { HomeArea } from "@/lib/types";
import {
  canFollow,
  canSend,
  canStartThread,
  canUnblock,
  followId,
  followersOf,
  isParticipant,
  MESSAGE_MAX,
  threadId,
  type DmMessage,
  type DmReport,
  type DmThread,
  type Follow,
  type FollowTarget,
} from "@/lib/social";
import { businessById } from "@/data/businesses";
import { businessOwnerId, userById } from "@/data/users";
import { roleOfUser, viewerFor } from "./eventsSlice";
import { seedDms, seedDmThreads, seedOrganiserRequests, seedFollows } from "@/data/demoSeeds";

export interface SocialState {
  profiles: PublicProfile[];
  follows: Follow[];
  dmThreads: DmThread[];
  dms: DmMessage[];
  dmReports: DmReport[];
  /** Requests to become an organiser, shared so any moderator can review them. */
  organiserRequests: OrganiserRequest[];
  /** per person: `${userId}:${threadId}` → when they last read it (this device) */
  dmRead: Record<string, string>;
}

export type SendResult = "ok" | "empty" | "long" | "personal" | "abusive" | "denied" | "blocked";

export interface SocialActions {
  upsertProfile: (p: PublicProfile) => void;
  /** Follow or unfollow; returns whether the person now follows. */
  toggleFollow: (type: FollowTarget, targetId: string) => boolean;
  /** Start (or reopen) a conversation with a business or organiser and send the first message. */
  startThread: (type: FollowTarget, targetId: string, text: string) => { result: SendResult; threadId?: string };
  sendDm: (threadId: string, text: string) => SendResult;
  setThreadBlocked: (threadId: string, blocked: boolean) => void;
  reportDm: (messageId: string, reason: string) => void;
  resolveDmReport: (id: string, outcome: "Removed" | "Dismissed") => void;
  markThreadRead: (threadId: string) => void;
  /** Tell one person something. Demo personas get it by role; personal accounts by their id. */
  notifyPerson: (userId: string, n: Omit<AppNotification, "id" | "at" | "read" | "roles" | "userIds">) => void;
  /** Ask a moderator to approve your own account as an organiser. */
  applyToOrganise: (about: string) => "ok" | "denied" | AboutProblem;
  /** Send the full organiser application (residents, including the demo resident). Returns field problems. */
  submitOrganiserApplication: (a: OrganiserApplication) => { ok: true } | { ok: false; errors: Record<string, string> };
  /** A moderator approves or declines a request. */
  reviewOrganiser: (id: string, status: "Approved" | "Declined", note?: string) => boolean;
}

interface Host extends SocialState {
  role: Role;
  notify: (n: Omit<AppNotification, "id" | "at" | "read">) => void;
}
type Set = (p: Partial<Host> | ((s: Host) => Partial<Host>)) => void;
type Get = () => Host;

const nowISO = () => new Date().toISOString();

export const socialInitial = (): SocialState => ({ profiles: [], follows: seedFollows, dmThreads: seedDmThreads, dms: seedDms, dmReports: [], organiserRequests: seedOrganiserRequests, dmRead: {} });

/** Display name of a follow or message target. */
export function targetName(type: FollowTarget, targetId: string) {
  return type === "business" ? (businessById(targetId)?.name ?? "A local business") : (userById(targetId)?.name ?? "An organiser");
}

function checkText(text: string): SendResult | null {
  const t = text.trim();
  if (!t) return "empty";
  if (t.length > MESSAGE_MAX) return "long";
  if (hasPersonalInfo(t)) return "personal";
  if (autoCheck({ title: "", description: t, hasPhoto: false, hasAudio: false }).some((f) => f === "language" || f === "harassment" || f === "hate")) return "abusive";
  return null;
}

export function socialActions(set: Set, get: Get): SocialActions {
  const me = () => viewerFor(get().role);

  /** Who receives a message in a thread: the other side. */
  const otherSide = (t: DmThread, senderId: string): string | undefined => {
    if (senderId !== t.residentId) return t.residentId;
    if (t.targetType === "organiser") return t.targetId;
    return businessOwnerId(t.targetId);
  };

  const actions: SocialActions = {
    applyToOrganise: (about) => {
      const v = me();
      // only a person's own account can ask (demo personas are fixed)
      const p = get().profiles.find((x) => x.id === v.userId);
      if (!p) return "denied";
      const bad = checkAbout(about);
      if (bad) return bad;
      const prev = requestOf(get().organiserRequests, v.userId);
      if (prev && prev.status !== "Declined") return "denied";
      const r: OrganiserRequest = { id: requestId(v.userId), userId: v.userId, name: p.name, area: p.area, about: about.trim(), status: "Pending", at: nowISO() };
      set((s) => ({ organiserRequests: [r, ...s.organiserRequests.filter((x) => x.id !== r.id)] }));
      get().notify({ kind: "system", title: "New organiser request", body: `${p.name.split(" ")[0]} asked to organise events.`, titleAr: "طلب جديد لتنظيم الفعاليات", bodyAr: `${p.name.split(" ")[0]} يطلب تنظيم فعاليات.`, href: "/admin/organisers", roles: ["admin"] });
      return "ok";
    },

    submitOrganiserApplication: (a) => {
      const v = me();
      if (v.role !== "member") return { ok: false, errors: { publicName: "Switch to your resident view to apply." } };
      const errors = organiserProblems({ ...a, contactEmail: "x@x.ae", contactPhone: "" });
      if (Object.keys(errors).length) return { ok: false, errors };
      const prev = requestOf(get().organiserRequests, v.userId);
      if (prev && prev.status !== "Declined") return { ok: false, errors: { publicName: "You already asked. Wait for a moderator." } };
      const p = get().profiles.find((x) => x.id === v.userId);
      const fallback = (p?.area ?? userById(v.userId)?.area ?? "Madinat Zayed") as HomeArea;
      const details: OrganiserDetails = {
        publicName: a.publicName.trim(),
        emirate: a.emirate,
        area: a.area,
        intro: a.intro.trim(),
        experience: a.experience.trim(),
        eventTypes: a.eventTypes.slice(0, 12),
        why: a.why.trim(),
        supporting: a.supporting.trim(),
      };
      const r: OrganiserRequest = { id: requestId(v.userId), userId: v.userId, name: details.publicName.slice(0, 40), area: isHomeArea(a.area) ? a.area : fallback, about: details.intro.slice(0, ABOUT_MAX), status: "Pending", at: nowISO(), details };
      set((s) => ({ organiserRequests: [r, ...s.organiserRequests.filter((x) => x.id !== r.id)] }));
      get().notify({ kind: "system", title: "New organiser request", body: `${r.name.split(" ")[0]} asked to organise events.`, titleAr: "طلب جديد لتنظيم الفعاليات", bodyAr: `${r.name.split(" ")[0]} يطلب تنظيم فعاليات.`, href: "/admin/organisers", roles: ["admin"] });
      return { ok: true };
    },

    reviewOrganiser: (id, status, note) => {
      if (get().role !== "admin") return false;
      const r = get().organiserRequests.find((x) => x.id === id);
      if (!r || r.status !== "Pending") return false;
      const clean = note?.trim().slice(0, NOTE_MAX) || undefined;
      const next: OrganiserRequest = { ...r, status, reviewedAt: nowISO(), ...(clean && status === "Declined" ? { note: clean } : {}) };
      set((s) => ({ organiserRequests: s.organiserRequests.map((x) => (x.id === id ? next : x)) }));
      actions.notifyPerson(
        r.userId,
        status === "Approved"
          ? { kind: "system", title: "You can now organise events", body: "A moderator approved your request. Switch to the organiser view from your profile.", titleAr: "يمكنك الآن تنظيم الفعاليات", bodyAr: "وافق أحد المشرفين على طلبك. انتقل إلى واجهة المنظّم من ملفك الشخصي.", href: "/profile#settings" }
          : { kind: "system", title: "Your organiser request was declined", body: clean ?? "A moderator declined it. You can ask again with more detail.", titleAr: "لم تتم الموافقة على طلب التنظيم", bodyAr: clean ?? "رفض أحد المشرفين الطلب. يمكنك الطلب مرة أخرى مع تفاصيل أكثر.", href: "/profile#settings" },
      );
      return true;
    },

    upsertProfile: (p) => set((s) => ({ profiles: s.profiles.some((x) => x.id === p.id) ? s.profiles.map((x) => (x.id === p.id ? p : x)) : [p, ...s.profiles] })),

    notifyPerson: (userId, n) => {
      const role = roleOfUser(userId);
      get().notify(role ? { ...n, roles: [role] } : { ...n, roles: [], userIds: [userId] });
    },

    toggleFollow: (type, targetId) => {
      const v = me();
      if (!canFollow(v, type, targetId)) return false;
      const fid = followId(v.userId, type, targetId);
      if (get().follows.some((f) => f.id === fid)) {
        set((s) => ({ follows: s.follows.filter((f) => f.id !== fid) }));
        return false;
      }
      set((s) => ({ follows: [{ id: fid, followerId: v.userId, targetType: type, targetId, at: nowISO() }, ...s.follows] }));
      const owner = type === "organiser" ? targetId : businessOwnerId(targetId);
      const who = userById(v.userId)?.name.split(" ")[0] ?? "Someone";
      if (owner) actions.notifyPerson(owner, { kind: "system", title: "New follower", body: `${who} now follows ${type === "business" ? targetName(type, targetId) : "you"}.`, href: type === "business" ? `/market/store/${targetId}` : `/profile/${targetId}` });
      return true;
    },

    startThread: (type, targetId, text) => {
      const v = me();
      if (!canStartThread(v, type, targetId)) return { result: "denied" };
      const tid = threadId(v.userId, type, targetId);
      const existing = get().dmThreads.find((t) => t.id === tid);
      if (existing?.blockedBy) return { result: "blocked", threadId: tid };
      const bad = checkText(text);
      if (bad) return { result: bad };
      if (!existing) set((s) => ({ dmThreads: [{ id: tid, residentId: v.userId, targetType: type, targetId, at: nowISO(), lastAt: nowISO() }, ...s.dmThreads] }));
      return { result: actions.sendDm(tid, text), threadId: tid };
    },

    sendDm: (tid, text) => {
      const v = me();
      const t = get().dmThreads.find((x) => x.id === tid);
      if (!t || !isParticipant(v, t)) return "denied";
      if (!canSend(v, t)) return "blocked";
      const bad = checkText(text);
      if (bad) return bad;
      const at = nowISO();
      const m: DmMessage = { id: newId("dmm"), threadId: tid, senderId: v.userId, text: text.trim(), at };
      set((s) => ({
        dms: [...s.dms, m],
        dmThreads: s.dmThreads.map((x) => (x.id === tid ? { ...x, lastAt: at } : x)),
        dmRead: { ...s.dmRead, [`${v.userId}:${tid}`]: at },
      }));
      const to = otherSide(t, v.userId);
      if (to) {
        const from = v.userId === t.residentId ? (userById(v.userId)?.name ?? "A resident") : targetName(t.targetType, t.targetId);
        actions.notifyPerson(to, { kind: "system", title: `Message from ${from}`, body: m.text.slice(0, 90), href: `/messages/${tid}` });
      }
      return "ok";
    },

    setThreadBlocked: (tid, blocked) => {
      const v = me();
      const t = get().dmThreads.find((x) => x.id === tid);
      if (!t || !isParticipant(v, t)) return;
      if (blocked && t.blockedBy) return;
      if (!blocked && !canUnblock(v, t)) return;
      set((s) => ({ dmThreads: s.dmThreads.map((x) => (x.id === tid ? (blocked ? { ...x, blockedBy: v.userId } : { ...x, blockedBy: undefined }) : x)) }));
    },

    reportDm: (messageId, reason) => {
      const v = me();
      const m = get().dms.find((x) => x.id === messageId);
      const t = m && get().dmThreads.find((x) => x.id === m.threadId);
      if (!m || !t || !isParticipant(v, t) || m.senderId === v.userId) return;
      if (get().dmReports.some((r) => r.messageId === messageId && r.reporterId === v.userId)) return;
      const r: DmReport = { id: newId("dmr"), messageId, threadId: t.id, reporterId: v.userId, reason: reason.trim().slice(0, 300) || "No reason given", at: nowISO(), status: "Open" };
      set((s) => ({ dmReports: [r, ...s.dmReports] }));
      get().notify({ kind: "system", title: "A direct message was reported", body: r.reason, href: "/admin/chats", roles: ["admin"] });
    },

    resolveDmReport: (rid, outcome) => {
      if (me().role !== "admin") return;
      const r = get().dmReports.find((x) => x.id === rid);
      if (!r) return;
      set((s) => ({
        dmReports: s.dmReports.map((x) => (x.id === rid ? { ...x, status: outcome } : x)),
        dms: outcome === "Removed" ? s.dms.map((m) => (m.id === r.messageId ? { ...m, hidden: true } : m)) : s.dms,
      }));
    },

    markThreadRead: (tid) => set((s) => ({ dmRead: { ...s.dmRead, [`${me().userId}:${tid}`]: nowISO() } })),
  };
  return actions;
}

/** Tell everyone who follows a business or organiser. One notification each, so read states stay separate. */
export function notifyFollowers(host: { follows: Follow[] } & Pick<SocialActions, "notifyPerson">, type: FollowTarget, targetId: string, n: Omit<AppNotification, "id" | "at" | "read" | "roles" | "userIds">, skip: string[] = []) {
  for (const uid of new Set(followersOf(host.follows, type, targetId))) if (!skip.includes(uid)) host.notifyPerson(uid, n);
}
