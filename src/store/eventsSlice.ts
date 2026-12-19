// Event organising data and actions: drafts, publishing, attendance, announcements, event chat,
// budgets, support requests, commitments, sponsorship proposals and feedback.
// Every action checks the rules in lib/events/access.ts against the signed-in persona and refuses otherwise.

import type {
  Announcement,
  AppNotification,
  BudgetItem,
  ChatMessage,
  ChatReport,
  Collaboration,
  CollabEntry,
  CollabType,
  Commitment,
  EventDraft,
  EventFeedback,
  HayyaEvent,
  LatLng,
  Registration,
  Role,
  SponsorshipProposal,
  SupportRequest,
} from "@/lib/types";
import type { DraftMeta } from "@/lib/organise";
import { canJoinChat, canManageEvent, canSubmitEvent, canViewProposal, isProposalOwner, isProposalRecipient, type Viewer } from "@/lib/events/access";
import { requestStatus } from "@/lib/events/funding";
import { autoCheck, hasPersonalInfo } from "@/lib/moderation";
import { clockTime } from "@/lib/events/discover";
import { demoAccounts, userById } from "@/data/users";
import { businessById } from "@/data/businesses";
import { draftFromEvent, seedAnnouncements, seedBudget, seedCommitments, seedRegistrations, seedRequests } from "@/data/eventSupport";
import { events as seedEvents } from "@/data/events";
import { DEMO_NOW } from "@/lib/format";
import { newId } from "@/lib/ids";
import { getActiveAccountId } from "@/lib/identity";
import { chatAccess, type DemoState } from "./demoSlice";
import { seedChat, seedChatRegistrations, seedChatReports } from "@/data/demoSeeds";

export interface EventsState {
  drafts: EventDraft[];
  registrations: Registration[];
  announcements: Announcement[];
  chat: ChatMessage[];
  chatReports: ChatReport[];
  /** per viewer: `${eventId}:${userId}` of people they have blocked in that event's chat */
  chatBlocks: Record<string, string[]>;
  /** `${userId}:${eventId}` → when they last read that chat */
  chatRead: Record<string, string>;
  budgetItems: BudgetItem[];
  supportRequests: SupportRequest[];
  commitments: Commitment[];
  feedback: EventFeedback[];
}

export interface ProposalInput {
  id?: string;
  eventId: string;
  businessId: string;
  type: CollabType;
  message: string;
  proposal: SponsorshipProposal;
}

export interface EventsActions {
  saveDraft: (d: EventDraft) => boolean;
  deleteDraft: (id: string) => void;
  /** Turns a draft into an event (submitted for review, or published by a moderator). Returns the event id. */
  publishDraft: (id: string) => string | null;
  setAttendance: (registrationId: string, attended: boolean) => void;
  postAnnouncement: (eventId: string, text: string) => boolean;
  /** "ok", or why the message was not sent */
  sendChat: (eventId: string, text: string) => "ok" | "empty" | "personal" | "abusive" | "denied";
  reportMessage: (messageId: string, reason: string) => void;
  toggleBlock: (eventId: string, userId: string) => void;
  hideMessage: (messageId: string) => void;
  resolveChatReport: (id: string, outcome: "Removed" | "Dismissed") => void;
  markChatRead: (eventId: string) => void;
  saveBudgetItem: (item: BudgetItem) => boolean;
  removeBudgetItem: (id: string) => void;
  saveRequest: (r: SupportRequest) => boolean;
  removeRequest: (id: string) => void;
  saveCommitment: (c: Commitment) => boolean;
  setCommitmentStatus: (id: string, status: Commitment["status"]) => void;
  leaveFeedback: (eventId: string, rating: number, text: string) => boolean;
  setOutcome: (eventId: string, text: string) => void;
  saveProposal: (p: ProposalInput) => string | null;
  sendProposal: (id: string) => void;
  withdrawProposal: (id: string) => void;
  markProposalViewed: (id: string) => void;
  respondToProposal: (id: string, action: "interested" | "accept" | "decline", text: string) => void;
  proposalMessage: (id: string, text: string) => void;
  offerSupport: (id: string, offer: { type: Commitment["type"]; description: string; value: number }) => void;
}

interface Host extends EventsState, Pick<DemoState, "chatClosed" | "chatRemoved" | "chatAdded"> {
  role: Role;
  plans: Record<string, import("@/lib/types").EventPlan>;
  events: HayyaEvent[];
  collaborations: Collaboration[];
  rsvps: string[];
  draftMeta: Record<string, DraftMeta>;
  notify: (n: Omit<AppNotification, "id" | "at" | "read">) => void;
}
type Set = (p: Partial<Host> | ((s: Host) => Partial<Host>)) => void;
type Get = () => Host;

const nowISO = () => new Date().toISOString();
const id = newId;

export function viewerFor(role: Role, accountId: string | null = getActiveAccountId()): Viewer {
  const own = role === "member" || role === "organiser" ? accountId : null;
  const userId = own ?? demoAccounts[role].userId;
  return { userId, role, businessId: userById(userId)?.businessId };
}

/** The demo role whose persona owns this user id (for notifications), if any. */
export function roleOfUser(userId: string): Role | undefined {
  return (Object.keys(demoAccounts) as Role[]).find((r) => demoAccounts[r].userId === userId);
}

export const areaCentres: Record<string, LatLng> = {
  Liwa: [23.14, 53.78],
  "Madinat Zayed": [23.652, 53.7046],
  Mirfa: [24.1, 53.48],
  Ruwais: [24.11, 52.73],
  Ghayathi: [23.84, 52.81],
  Sila: [24.05, 51.77],
  Delma: [24.5, 52.31],
};

const draftSeed = seedEvents.find((e) => e.id === "ev-souq-draft");

export const eventsInitial = (): EventsState => ({
  drafts: draftSeed ? [draftFromEvent(draftSeed, "u-omar", 1)] : [],
  registrations: [...seedRegistrations, ...seedChatRegistrations],
  announcements: seedAnnouncements,
  chat: [...seedAnnouncements.map((a) => ({ id: `cm-${a.id}`, eventId: a.eventId, userId: a.authorId, text: a.text, at: a.at, kind: "announcement" as const })), ...seedChat].sort((a, b) => a.at.localeCompare(b.at)),
  chatReports: seedChatReports,
  chatBlocks: {},
  chatRead: {},
  budgetItems: seedBudget,
  supportRequests: seedRequests,
  commitments: seedCommitments,
  feedback: [],
});

/** Seed events without the old draft (it now lives in drafts). */
export const seedEventsList = () => seedEvents.filter((e) => e.id !== "ev-souq-draft");

export function eventsActions(set: Set, get: Get): EventsActions {
  const me = () => viewerFor(get().role);
  const ev = (eventId: string) => get().events.find((e) => e.id === eventId);
  const manages = (eventId: string) => {
    const e = ev(eventId);
    return !!e && canManageEvent(me(), e);
  };
  const collab = (cid: string) => get().collaborations.find((c) => c.id === cid);
  const patchCollab = (cid: string, patch: Partial<Collaboration>, entry?: Omit<CollabEntry, "at">) =>
    set((s) => ({
      collaborations: s.collaborations.map((c) => (c.id === cid ? { ...c, ...patch, history: entry ? [...c.history, { ...entry, at: nowISO() }] : c.history } : c)),
    }));
  const myName = () => {
    const v = me();
    if (v.role === "business" && v.businessId) return businessById(v.businessId)?.name ?? "A business";
    return userById(v.userId)?.name ?? "Organiser";
  };
  const refreshRequests = (eventId: string) =>
    set((s) => ({ supportRequests: s.supportRequests.map((r) => (r.eventId === eventId ? { ...r, status: requestStatus(r, s.commitments) } : r)) }));

  return {
    saveDraft: (d) => {
      if (d.ownerId !== me().userId) return false;
      const next = { ...d, updatedAt: nowISO() };
      set((s) => ({ drafts: s.drafts.some((x) => x.id === d.id) ? s.drafts.map((x) => (x.id === d.id ? next : x)) : [next, ...s.drafts] }));
      return true;
    },
    deleteDraft: (did) => set((s) => ({ drafts: s.drafts.filter((d) => d.id !== did || d.ownerId !== me().userId) })),

    publishDraft: (did) => {
      const v = me();
      const d = get().drafts.find((x) => x.id === did);
      if (!d || d.ownerId !== v.userId) return null;
      const f = d.form;
      const existing = d.eventId ? ev(d.eventId) : undefined;
      if (existing && !canManageEvent(v, existing)) return null;
      if (!existing && !canSubmitEvent(v)) return null;
      const online = f.format === "Online";
      const status: HayyaEvent["status"] =
        existing && existing.status !== "Draft" && existing.status !== "Rejected" ? existing.status : v.role === "admin" ? "Published" : "Pending review";
      const e: HayyaEvent = {
        id: existing?.id ?? id("ev"),
        title: f.title.trim(),
        category: f.category,
        image: f.image,
        organiserId: existing?.organiserId ?? v.userId,
        start: `${f.date}T${f.start}:00+04:00`,
        end: `${f.date}T${f.end}:00+04:00`,
        area: f.area,
        venue: online ? "Online" : f.venue.trim(),
        placeId: f.placeId || undefined,
        coords: f.coords ?? areaCentres[f.area] ?? areaCentres["Madinat Zayed"],
        summary: f.summary.trim(),
        description: f.description.trim() || f.summary.trim(),
        schedule: existing?.schedule ?? (f.plan?.schedule ?? []).map((x) => ({ time: clockTime(x.at, f.start), title: x.title })),
        price: Math.max(0, f.price),
        capacity: Math.max(1, f.capacity),
        registered: existing?.registered ?? 0,
        sponsors: existing?.sponsors ?? [],
        accessibility: f.accessibility,
        tags: [...new Set([f.category.toLowerCase(), ...(f.template ? [f.template] : []), ...(existing?.tags ?? [])])],
        status,
        communityCreated: true,
        familyFriendly: f.familyFriendly,
        interest: existing?.interest ?? 0,
        stampId: existing?.stampId,
        featured: existing?.featured,
        format: f.format,
        onlineLink: f.onlineLink.trim() || undefined,
        language: f.language,
        rsvpRequired: f.rsvpRequired,
        waitlist: f.waitlist,
        registrationCloses: f.registrationCloses || undefined,
        requirements: f.requirements.trim() || undefined,
        needs: f.needs,
        outcome: existing?.outcome,
        updatedAt: nowISO(),
      };
      const at = nowISO();
      const newBudget: BudgetItem[] = existing ? [] : (f.budget ?? []).filter((b) => b.name.trim()).map((b) => ({ ...b, id: id("bi"), eventId: e.id }));
      const newRequests: SupportRequest[] = existing ? [] : (f.requests ?? []).filter((r) => r.what.trim()).map((r) => ({ ...r, id: id("sr"), eventId: e.id, status: "Open", createdAt: at }));
      const plan = !existing && f.plan
        ? {
            eventId: e.id,
            overview: e.summary,
            audience: f.audience ?? "",
            venue: e.venue,
            budget: [],
            equipment: f.plan.resources.map((item) => ({ item, done: false })),
            schedule: f.plan.schedule.map((x) => ({ time: clockTime(x.at, f.start), title: x.title })),
            promotion: [],
            timeline: [...f.plan.timeline.map((t) => ({ when: t.when, task: t.task, done: false })), ...f.plan.checklist.map((task) => ({ when: "Checklist", task, done: false }))],
            partners: [],
            risks: f.plan.risks,
            source: "demo" as const,
            generatedAt: at,
          }
        : null;
      set((s) => ({
        events: existing ? s.events.map((x) => (x.id === e.id ? e : x)) : [e, ...s.events],
        budgetItems: [...s.budgetItems, ...newBudget],
        supportRequests: [...s.supportRequests, ...newRequests],
        ...(plan ? { plans: { ...s.plans, [e.id]: plan } } : {}),
        drafts: s.drafts.filter((x) => x.id !== did),
        draftMeta: {
          ...s.draftMeta,
          [e.id]: {
            audience: s.draftMeta[e.id]?.audience ?? "",
            budget: s.draftMeta[e.id]?.budget ?? 0,
            equipment: s.draftMeta[e.id]?.equipment ?? [],
            needsSponsorship: f.needs.includes("Sponsors"),
            needsEquipment: f.needs.includes("Equipment"),
            needsFood: f.needs.includes("Vendors"),
          },
        },
      }));
      if (!existing && status === "Pending review")
        get().notify({ kind: "system", title: "Event submitted for review", body: `${e.title} by ${userById(v.userId)?.name ?? "an organiser"}.`, href: "/admin/community?tab=events", roles: ["admin"] });
      return e.id;
    },

    setAttendance: (rid, attended) => {
      const r = get().registrations.find((x) => x.id === rid);
      if (!r || !manages(r.eventId)) return;
      set((s) => ({ registrations: s.registrations.map((x) => (x.id === rid ? { ...x, attended } : x)) }));
    },

    postAnnouncement: (eventId, text) => {
      const t = text.trim().slice(0, 800);
      const e = ev(eventId);
      if (!t || !e || !manages(eventId)) return false;
      const at = nowISO();
      const a: Announcement = { id: id("an"), eventId, authorId: me().userId, text: t, at };
      set((s) => ({ announcements: [a, ...s.announcements], chat: [...s.chat, { id: id("cm"), eventId, userId: a.authorId, text: t, at, kind: "announcement" }] }));
      // tell each registered demo persona (other than the author)
      const roles = [...new Set(get().registrations.filter((r) => r.eventId === eventId && r.status !== "Cancelled" && r.userId !== a.authorId).map((r) => roleOfUser(r.userId)))].filter((r): r is Role => !!r);
      if (roles.length) get().notify({ kind: "event", title: `Announcement: ${e.title}`, body: t.slice(0, 120), href: `/chats/${eventId}`, roles });
      return true;
    },

    sendChat: (eventId, text) => {
      const t = text.trim().slice(0, 600);
      const e = ev(eventId);
      const v = me();
      if (!t) return "empty";
      if (!e) return "denied";
      const registered = get().registrations.some((r) => r.eventId === eventId && r.userId === v.userId && r.status !== "Cancelled");
      const mod = chatAccess(get(), eventId, v.userId);
      if (mod === "closed" || mod === "removed") return "denied";
      if (mod !== "added" && !canJoinChat(v, e, registered)) return "denied";
      // chats are pseudonymous: personal contact details are not posted
      if (hasPersonalInfo(t)) return "personal";
      // the shared server refuses abusive messages too; say so here instead of failing silently
      if (autoCheck({ title: "", description: t, hasPhoto: false, hasAudio: false }).some((f) => f === "language" || f === "harassment" || f === "hate")) return "abusive";
      set((s) => ({ chat: [...s.chat, { id: id("cm"), eventId, userId: v.userId, text: t, at: nowISO(), kind: "message" }], chatRead: { ...s.chatRead, [`${v.userId}:${eventId}`]: nowISO() } }));
      return "ok";
    },

    reportMessage: (messageId, reason) => {
      const m = get().chat.find((x) => x.id === messageId);
      if (!m) return;
      const r: ChatReport = { id: id("cr"), messageId, eventId: m.eventId, reporterId: me().userId, reason: reason.trim().slice(0, 300) || "No reason given", at: nowISO(), status: "Open" };
      set((s) => ({ chatReports: [r, ...s.chatReports] }));
      get().notify({ kind: "system", title: "A chat message was reported", body: r.reason, href: "/admin/chats", roles: ["admin"] });
    },

    toggleBlock: (eventId, userId) => {
      const v = me().userId;
      const key = `${eventId}:${userId}`;
      if (userId === v) return;
      set((s) => {
        const list = s.chatBlocks[v] ?? [];
        return { chatBlocks: { ...s.chatBlocks, [v]: list.includes(key) ? list.filter((k) => k !== key) : [...list, key] } };
      });
    },

    hideMessage: (messageId) => {
      const m = get().chat.find((x) => x.id === messageId);
      if (!m || !manages(m.eventId)) return;
      set((s) => ({ chat: s.chat.map((x) => (x.id === messageId ? { ...x, hidden: true } : x)) }));
    },

    resolveChatReport: (rid, outcome) => {
      if (me().role !== "admin") return;
      const r = get().chatReports.find((x) => x.id === rid);
      if (!r) return;
      set((s) => ({
        chatReports: s.chatReports.map((x) => (x.id === rid ? { ...x, status: outcome } : x)),
        chat: outcome === "Removed" ? s.chat.map((m) => (m.id === r.messageId ? { ...m, hidden: true } : m)) : s.chat,
      }));
    },

    markChatRead: (eventId) => set((s) => ({ chatRead: { ...s.chatRead, [`${me().userId}:${eventId}`]: nowISO() } })),

    saveBudgetItem: (item) => {
      if (!manages(item.eventId) || !item.name.trim()) return false;
      const clean = { ...item, name: item.name.trim().slice(0, 120), unitCost: Math.max(0, Math.round(item.unitCost)), qty: Math.max(1, Math.round(item.qty)) };
      set((s) => ({ budgetItems: s.budgetItems.some((x) => x.id === item.id) ? s.budgetItems.map((x) => (x.id === item.id ? clean : x)) : [...s.budgetItems, clean] }));
      return true;
    },
    removeBudgetItem: (bid) => {
      const b = get().budgetItems.find((x) => x.id === bid);
      if (!b || !manages(b.eventId)) return;
      set((s) => ({ budgetItems: s.budgetItems.filter((x) => x.id !== bid) }));
    },

    saveRequest: (r) => {
      if (!manages(r.eventId) || !r.what.trim()) return false;
      const clean = { ...r, what: r.what.trim().slice(0, 140), value: Math.max(0, Math.round(r.value)), qty: Math.max(1, Math.round(r.qty)) };
      set((s) => ({ supportRequests: s.supportRequests.some((x) => x.id === r.id) ? s.supportRequests.map((x) => (x.id === r.id ? clean : x)) : [...s.supportRequests, clean] }));
      refreshRequests(r.eventId);
      return true;
    },
    removeRequest: (rid) => {
      const r = get().supportRequests.find((x) => x.id === rid);
      if (!r || !manages(r.eventId)) return;
      set((s) => ({ supportRequests: s.supportRequests.filter((x) => x.id !== rid), commitments: s.commitments.map((c) => (c.requestId === rid ? { ...c, requestId: undefined } : c)) }));
    },

    saveCommitment: (c) => {
      if (!manages(c.eventId) || !c.description.trim()) return false;
      const clean = { ...c, value: Math.max(0, Math.round(c.value)) };
      set((s) => ({ commitments: s.commitments.some((x) => x.id === c.id) ? s.commitments.map((x) => (x.id === c.id ? clean : x)) : [...s.commitments, clean] }));
      refreshRequests(c.eventId);
      return true;
    },
    setCommitmentStatus: (cid, status) => {
      const c = get().commitments.find((x) => x.id === cid);
      if (!c) return;
      const v = me();
      const owner = manages(c.eventId);
      // the business that offered may withdraw its own offer; everything else is the organiser's call
      const offerer = status === "Withdrawn" && !!v.businessId && v.businessId === c.businessId;
      if (!owner && !offerer) return;
      set((s) => ({ commitments: s.commitments.map((x) => (x.id === cid ? { ...x, status } : x)) }));
      refreshRequests(c.eventId);
      if (c.collabId && owner && status === "Confirmed")
        patchCollab(c.collabId, {}, { by: myName(), text: `Confirmed: ${c.description}`, kind: "status", side: "organiser" });
    },

    leaveFeedback: (eventId, rating, text) => {
      const v = me();
      const e = ev(eventId);
      const went = get().registrations.some((r) => r.eventId === eventId && r.userId === v.userId && r.status === "Going");
      if (!e || !went || new Date(e.end) > DEMO_NOW) return false;
      const f: EventFeedback = { id: id("fb"), eventId, userId: v.userId, rating: Math.min(5, Math.max(1, Math.round(rating))), text: text.trim().slice(0, 600), at: nowISO() };
      set((s) => ({ feedback: [f, ...s.feedback.filter((x) => !(x.eventId === eventId && x.userId === v.userId))] }));
      return true;
    },
    setOutcome: (eventId, text) => {
      if (!manages(eventId)) return;
      set((s) => ({ events: s.events.map((e) => (e.id === eventId ? { ...e, outcome: text.trim().slice(0, 1200) } : e)) }));
    },

    saveProposal: (p) => {
      const v = me();
      const e = ev(p.eventId);
      if (!e || !canManageEvent(v, e)) return null;
      const existing = p.id ? collab(p.id) : undefined;
      if (existing && (!isProposalOwner(v, existing) || ["Accepted", "Declined", "Withdrawn"].includes(existing.status))) return null;
      const proposal = { ...p.proposal, updatedAt: nowISO() };
      if (existing) {
        patchCollab(existing.id, { proposal, message: p.message, type: p.type });
        return existing.id;
      }
      const c: Collaboration = {
        id: id("c"),
        eventId: p.eventId,
        businessId: p.businessId,
        organiserId: e.organiserId,
        type: p.type,
        reason: "Proposal written by the organiser",
        score: 0,
        message: p.message,
        offer: {},
        status: "Draft",
        history: [{ at: nowISO(), by: myName(), text: "Proposal drafted", kind: "status", side: "organiser" }],
        proposal,
      };
      set((s) => ({ collaborations: [c, ...s.collaborations] }));
      return c.id;
    },

    sendProposal: (cid) => {
      const c = collab(cid);
      if (!c || !isProposalOwner(me(), c) || !["Draft", "Suggested", "Saved"].includes(c.status)) return;
      patchCollab(cid, { status: "Sent" }, { by: myName(), text: "Proposal sent", kind: "status", side: "organiser" });
      const e = ev(c.eventId);
      get().notify({ kind: "collab", title: "New collaboration proposal", body: `${myName()} sent a proposal for ${e?.title ?? "an event"}.`, href: `/proposals/${cid}`, roles: ["business"] });
    },

    withdrawProposal: (cid) => {
      const c = collab(cid);
      if (!c || !isProposalOwner(me(), c) || ["Accepted", "Declined", "Withdrawn"].includes(c.status)) return;
      patchCollab(cid, { status: "Withdrawn" }, { by: myName(), text: "Proposal withdrawn", kind: "status", side: "organiser" });
      set((s) => ({ commitments: s.commitments.map((x) => (x.collabId === cid && x.status === "Pledged" ? { ...x, status: "Withdrawn" } : x)) }));
      refreshRequests(c.eventId);
    },

    markProposalViewed: (cid) => {
      const c = collab(cid);
      if (!c || !isProposalRecipient(me(), c) || c.status !== "Sent") return;
      patchCollab(cid, { status: "Viewed" }, { by: myName(), text: "Viewed the proposal", kind: "status", side: "business" });
    },

    respondToProposal: (cid, action, text) => {
      const c = collab(cid);
      const v = me();
      if (!c || !isProposalRecipient(v, c) || !canViewProposal(v, c) || ["Accepted", "Declined", "Withdrawn"].includes(c.status)) return;
      const status = action === "accept" ? "Accepted" : action === "decline" ? "Declined" : "Interested";
      const words = text.trim().slice(0, 600);
      const label = action === "accept" ? "Accepted" : action === "decline" ? "Declined" : "Interested";
      patchCollab(cid, { status }, { by: myName(), text: words ? `${label}: ${words}` : label, kind: "status", side: "business" });
      const e = ev(c.eventId);
      if (action === "accept" && e && !e.sponsors.some((sp) => sp.businessId === c.businessId))
        set((s) => ({ events: s.events.map((x) => (x.id === e.id ? { ...x, sponsors: [...x.sponsors, { businessId: c.businessId, role: c.type }] } : x)) }));
      if (action === "decline") {
        set((s) => ({ commitments: s.commitments.map((x) => (x.collabId === cid && x.status === "Pledged" ? { ...x, status: "Withdrawn" } : x)) }));
        refreshRequests(c.eventId);
      }
      get().notify({
        kind: "collab",
        title: action === "accept" ? "A business accepted your proposal" : action === "decline" ? "A business declined your proposal" : "A business is interested in your proposal",
        body: `${myName()} · ${e?.title ?? ""}${words ? ` — “${words.slice(0, 80)}”` : ""}`,
        href: `/proposals/${cid}`,
        roles: ["organiser"],
      });
    },

    proposalMessage: (cid, text) => {
      const c = collab(cid);
      const v = me();
      const t = text.trim().slice(0, 800);
      if (!c || !t || !canViewProposal(v, c)) return;
      const side = isProposalRecipient(v, c) ? "business" : "organiser";
      const status = side === "business" && (c.status === "Sent" || c.status === "Viewed") ? "In discussion" : c.status;
      patchCollab(cid, { status }, { by: myName(), text: t, kind: "message", side });
      get().notify({ kind: "collab", title: "New message about a proposal", body: `${myName()}: ${t.slice(0, 90)}`, href: `/proposals/${cid}`, roles: [side === "business" ? "organiser" : "business"] });
    },

    offerSupport: (cid, offer) => {
      const c = collab(cid);
      const v = me();
      if (!c || !isProposalRecipient(v, c) || !canViewProposal(v, c) || ["Declined", "Withdrawn"].includes(c.status) || !offer.description.trim()) return;
      const biz = businessById(c.businessId);
      const cm: Commitment = {
        id: id("cm"),
        eventId: c.eventId,
        from: biz?.name ?? "A business",
        businessId: c.businessId,
        type: offer.type,
        description: offer.description.trim().slice(0, 200),
        value: Math.max(0, Math.round(offer.value)),
        status: "Pledged",
        collabId: cid,
        at: nowISO(),
      };
      set((s) => ({ commitments: [...s.commitments, cm] }));
      patchCollab(cid, { status: c.status === "Accepted" ? "Accepted" : "In discussion" }, { by: myName(), text: `Offered (${offer.type.toLowerCase()}): ${cm.description}${cm.value ? ` · about AED ${cm.value.toLocaleString("en-US")}` : ""}`, kind: "offer", side: "business" });
      get().notify({ kind: "collab", title: "Support offered for your event", body: `${cm.from}: ${cm.description}`, href: `/proposals/${cid}`, roles: ["organiser"] });
    },
  };
}
