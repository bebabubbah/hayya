"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  AppNotification,
  CartLine,
  Collaboration,
  CollabStatus,
  ContentReport,
  Enquiry,
  EventPlan,
  HayyaEvent,
  ListingApplication,
  ModerationStatus,
  Product,
  Role,
  Sighting,
  Area,
} from "@/lib/types";
import { products as seedProducts, productById as seedProductById } from "@/data/products";
import { sightings as seedSightings, listingApplications, contentReports } from "@/data/community";
import { collaborations as seedCollabs } from "@/data/organise";
import { notifications as seedNotifications } from "@/data/notifications";
import { initialStamps, quests, stamps, XP } from "@/data/play";
import { businessById } from "@/data/businesses";
import { demoAccounts, registerAccountProfiles, userById } from "@/data/users";
import type { DraftMeta } from "@/lib/organise";
import { seedMemories, storyById, type GhafMemory, type MemoryStatus } from "@/data/ghaf";
import { defaultCompanion, type AnimalId, type Companion, type ItemSlot } from "@/data/wildlife";
import {
  seedContributions,
  seedQueue,
  branchOf,
  leafIdFor,
  type Contribution,
  type ContributionStatus,
  type InterestRequest,
  type ModerationRecord,
  type Availability,
  memoryAsContribution,
} from "@/data/sharing";
import type { WildCompanion } from "@/data/companions";
import { autoCheck } from "@/lib/moderation";
import { translate, type Key } from "@/lib/i18n";
import { DEMO_NOW } from "@/lib/format";
import type { Emirate } from "@/data/uae";
import { newId } from "@/lib/ids";
import { getActiveAccountId, setActiveAccountId } from "@/lib/identity";
import { isApprovedOrganiser } from "@/lib/organisers";
import { useAccount } from "@/lib/platform";

/** A demo organiser request approved here, or a server account whose organiser application a moderator approved. */
const mayOrganise = (list: Parameters<typeof isApprovedOrganiser>[0], id: string) => {
  const acc = useAccount.getState().account;
  return isApprovedOrganiser(list, id) || (!!acc && acc.id === id && !!acc.isOrganiser);
};
import { demoActions, demoInitial, type DemoActions, type DemoState } from "./demoSlice";
import { notifyFollowers, socialActions, socialInitial, type SocialActions, type SocialState } from "./socialSlice";
import { publicPart, rememberAccountActive, type PublicProfile } from "@/lib/account";
import { followersOf, isMyNotification } from "@/lib/social";
import { eventsActions, eventsInitial, seedEventsList, viewerFor, type EventsActions, type EventsState } from "./eventsSlice";
import { canManageEvent } from "@/lib/events/access";

export type SaveKind = "places" | "events" | "products" | "businesses";

export interface XPEntry {
  at: string;
  label: string;
  amount: number;
}

export interface Celebration {
  kind: "stamp" | "level" | "quest";
  title: string;
  subtitle: string;
  stampId?: string;
  xp?: number;
}

interface State extends EventsState, SocialState, DemoState {
  /** This tab's own account id when signed in with one (not saved with the rest; see lib/identity). */
  accountId: string | null;
  role: Role;
  area: Area | Emirate | "All";
  saved: Record<SaveKind, string[]>;
  cart: CartLine[];
  rsvps: string[];
  checkins: string[];
  xp: number;
  xpLog: XPEntry[];
  spent: number;
  redeemed: { rewardId: string; code: string; at: string }[];
  stampsEarned: { stampId: string; at: string }[];
  questLog: Record<string, string[]>;
  questsDone: string[];
  /** When each tracked action happened (tracker id → unique keys with time), for quests that run on set dates. */
  activity: Record<string, { k: string; at: string }[]>;
  /** Weekly quests from moderators whose points were already given. */
  questClaims: string[];
  supportedBusinesses: string[];
  events: HayyaEvent[];
  plans: Record<string, EventPlan>;
  draftMeta: Record<string, DraftMeta>;
  collaborations: Collaboration[];
  sightings: Sighting[];
  products: Product[];
  enquiries: Enquiry[];
  notifications: AppNotification[];
  listings: ListingApplication[];
  reports: ContentReport[];
  dismissedIdeas: string[];
  shares: number;
  celebration: Celebration | null;
  /** Ghaf tree activity for the demo member. */
  /** notified: day keys whose fallen leaf was announced; notify: system notifications opted in. */
  ghaf: { read: string[]; readDays: string[]; met: string[]; notified?: string[]; notify?: boolean };
  memories: GhafMemory[];
  /** Legacy photo companion (2D) per demo user id; superseded by companion3d. */
  companions: Record<string, Companion>;
  /** Sharing Circle contributions (all statuses; only Approved ones are public). */
  contributions: Contribution[];
  moderationLog: ModerationRecord[];
  interests: InterestRequest[];
  /** Community leaf ids this device has already watched grow on the tree. */
  grownLeaves: string[];
  /** One primary 3D wildlife companion per demo user id. */
  companion3d: Record<string, WildCompanion>;
}

export type NewContribution = Omit<Contribution, "id" | "status" | "flags" | "submittedAt" | "approvedAt" | "leafId" | "sample" | "availability" | "moderatorNote">;

interface Actions extends EventsActions, SocialActions, DemoActions {
  /** Sign in with the device's own account (a resident), or with a demo persona. */
  signInAccount: (p: PublicProfile) => void;
  /** Your own account as a member or, once a moderator approved it, as an organiser. */
  setAccountView: (view: "member" | "organiser") => boolean;
  setRole: (role: Role) => void;
  setArea: (area: Area | Emirate | "All") => void;
  toggleSave: (kind: SaveKind, id: string) => boolean;
  addToCart: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  submitOrder: (input: { businessId: string; fulfilment: "Collection" | "Delivery"; message: string }) => Enquiry;
  sendQuestion: (businessId: string, message: string) => void;
  toggleRsvp: (eventId: string) => boolean;
  checkIn: (eventId: string) => void;
  recordShare: (eventId: string) => void;
  progressQuest: (questId: string, key: string) => void;
  /** Give a finished moderator quest's points, once. */
  claimServerQuest: (id: string, title: string, points: number) => boolean;
  awardXP: (amount: number, label: string) => void;
  redeem: (rewardId: string, cost: number) => string | null;
  dismissCelebration: () => void;
  markRead: (id: string) => void;
  /** Marks everything addressed to the signed-in person as read. */
  markAllRead: (role?: Role) => void;
  /** Remove one notification from this device. */
  dismissNotification: (id: string) => void;
  /** Remove the ones already read that this persona sees. */
  clearReadNotifications: () => void;
  notify: (n: Omit<AppNotification, "id" | "at" | "read">) => void;
  submitSighting: (s: Sighting) => void;
  moderateSighting: (id: string, status: ModerationStatus, reason?: string) => void;
  verifySighting: (id: string) => void;
  confirmSighting: (id: string) => void;
  upsertEvent: (e: HayyaEvent) => void;
  updateEvent: (id: string, patch: Partial<HayyaEvent>) => void;
  moderateEvent: (id: string, approve: boolean) => void;
  savePlan: (plan: EventPlan) => void;
  setDraftMeta: (eventId: string, meta: DraftMeta) => void;
  submitEventForReview: (eventId: string) => void;
  upsertCollab: (c: Collaboration) => void;
  setCollabStatus: (id: string, status: CollabStatus, by: string, text: string) => void;
  upsertProduct: (p: Product) => void;
  setEnquiryStatus: (id: string, status: Enquiry["status"]) => void;
  moderateListing: (id: string, status: ModerationStatus, note?: string) => void;
  resolveReport: (id: string, status: ContentReport["status"]) => void;
  dismissIdea: (id: string) => void;
  readGhafStory: (storyId: string, todayKey: string | null) => void;
  meetVisitor: (animalId: string) => void;
  /** Announce a day's fallen leaf once. Returns true the first time. */
  announceLeaf: (day: string, category: string) => boolean;
  setLeafAlerts: (on: boolean) => void;
  submitMemory: (m: GhafMemory) => void;
  moderateMemory: (id: string, status: MemoryStatus, note?: string) => void;
  chooseCompanion: (userId: string, animalId: AnimalId) => void;
  setCompanionItem: (userId: string, slot: ItemSlot, itemId: string) => void;
  submitContribution: (c: NewContribution) => Contribution;
  moderateContribution: (id: string, decision: ContributionStatus, reviewer: string, note?: string) => void;
  sendInterest: (contributionId: string, userId: string, message: string) => void;
  withdrawInterest: (id: string) => void;
  markLeavesGrown: (leafIds: string[]) => void;
  setAvailability: (id: string, availability: Availability) => void;
  saveCompanion3d: (userId: string, c: Omit<WildCompanion, "createdAt" | "updatedAt">) => void;
  resetDemo: () => void;
}

const nowISO = () => new Date().toISOString();
/** A new record id, unique across devices (see lib/ids). */
export const uid = newId;

const seedEnquiries: Enquiry[] = [
  {
    id: "enq-1",
    businessId: "b-nakhla",
    from: "Layla R.",
    kind: "Order request",
    lines: [{ productId: "pr-luqaimat", qty: 2 }],
    message: "Could I collect around 6pm on Thursday? Extra date syrup on the side please.",
    fulfilment: "Collection",
    at: "2026-12-13T19:42:00+04:00",
    status: "New",
    total: 70,
  },
  {
    id: "enq-2",
    businessId: "b-nakhla",
    from: "Khalid J.",
    kind: "Question",
    message: "Do you do a smaller cardamom cake for 4–6 people?",
    at: "2026-12-12T12:10:00+04:00",
    status: "Replied",
  },
  {
    id: "enq-3",
    businessId: "b-nakhla",
    from: "Reem A.",
    kind: "Order request",
    lines: [
      { productId: "pr-maamoul", qty: 1 },
      { productId: "pr-khameer", qty: 2 },
    ],
    message: "For a family breakfast on Saturday.",
    fulfilment: "Delivery",
    at: "2026-12-11T09:05:00+04:00",
    status: "Confirmed",
    total: 92,
  },
];

const initialState = (): State => ({
  role: "member",
  area: "All",
  saved: { places: ["p-mezairaa-fort", "p-qahwa-room"], events: ["ev-heritage"], products: ["pr-sidr"], businesses: [] },
  cart: [],
  rsvps: ["ev-heritage"],
  checkins: ["ev-geminids"],
  xp: 1240,
  xpLog: [
    { at: "2026-12-13T23:30:00+04:00", label: "Checked in: Geminids Meteor Watch", amount: 150 },
    { at: "2026-12-08T16:30:00+04:00", label: "Sighting approved: Double rainbow", amount: 80 },
    { at: "2026-12-01T19:00:00+04:00", label: "Supported Qahwat Al Dhafra", amount: 60 },
  ],
  spent: 0,
  redeemed: [],
  stampsEarned: initialStamps,
  questLog: { "q-biz": ["b-qahwa"], "q-new": ["p-qahwa-room"] },
  questsDone: [],
  activity: {},
  questClaims: [],
  supportedBusinesses: ["b-qahwa"],
  events: seedEventsList(),
  plans: {},
  draftMeta: {},
  collaborations: seedCollabs,
  sightings: seedSightings,
  products: seedProducts,
  enquiries: seedEnquiries,
  notifications: seedNotifications,
  listings: listingApplications,
  reports: contentReports,
  dismissedIdeas: [],
  shares: 0,
  celebration: null,
  ghaf: { read: [], readDays: [], met: [], notified: [], notify: false },
  memories: seedMemories,
  companions: {
    "u-reem": { ...defaultCompanion("gazelle", "2026-12-02T10:00:00+04:00"), frame: "fr-sadu" },
    "u-khalid": { ...defaultCompanion("fox", "2026-12-04T19:00:00+04:00"), backdrop: "bg-night" },
  },
  contributions: [...seedQueue, ...seedContributions],
  moderationLog: [],
  interests: [],
  grownLeaves: [...seedContributions.map((c) => c.leafId!), ...seedMemories.filter((m) => m.status === "Approved").map((m) => `leaf-3-${m.id}`)],
  companion3d: {
    "u-reem": { speciesId: "sand-gazelle", name: "Reema", look: { eyes: "almond", eyeColour: "#3b2a1e", coat: 0, expression: "calm", accessory: "sadu", scarfColour: "#9c3b2e" }, createdAt: "2026-12-02T10:00:00+04:00", updatedAt: "2026-12-02T10:00:00+04:00" },
    "u-khalid": { speciesId: "red-fox", name: "Thaloob", look: { eyes: "round", eyeColour: "#c08a2b", coat: 0, expression: "curious", accessory: "scarf", scarfColour: "#3f5b4a" }, createdAt: "2026-12-04T19:00:00+04:00", updatedAt: "2026-12-04T19:00:00+04:00" },
  },
  ...eventsInitial(),
  ...socialInitial(),
  ...demoInitial(),
  accountId: null,
});

/** A notification written in both languages from translation keys. */
const both = (key: Key, vars?: Record<string, string | number>) => ({ en: translate("en", key, vars), ar: translate("ar", key, vars) });

export const useHayya = create<State & Actions>()(
  persist(
    (set, get) => {
      const award = (amount: number, label: string) =>
        set((s) => ({ xp: s.xp + amount, xpLog: [{ at: nowISO(), label, amount }, ...s.xpLog].slice(0, 50) }));

      const grantStamp = (stampId: string, xp: number = XP.checkIn) => {
        const s = get();
        if (s.stampsEarned.some((x) => x.stampId === stampId)) return false;
        const stamp = stamps.find((x) => x.id === stampId);
        if (!stamp) return false;
        set({
          stampsEarned: [...s.stampsEarned, { stampId, at: nowISO() }],
          celebration: { kind: "stamp", title: stamp.name, subtitle: stamp.description, stampId, xp: xp || undefined },
        });
        get().notify({ kind: "stamp", title: "You earned a new passport stamp", body: `${stamp.name} — ${stamp.rarity} · ${stamp.collection}`, href: "/play", roles: ["member", "organiser"] });
        return true;
      };

      return {
        ...initialState(),

        setRole: (role) => {
          // picking a demo persona leaves your own account
          rememberRole(role);
          rememberAccountActive(false);
          setActiveAccountId(null);
          set({ role, accountId: null });
        },
        signInAccount: (p) => {
          // an approved organiser comes back to the view they last used
          const role: Role = storedRole() === "organiser" && mayOrganise(get().organiserRequests, p.id) ? "organiser" : "member";
          rememberRole(role);
          rememberAccountActive(true);
          setActiveAccountId(p.id);
          set({ role, accountId: p.id });
          const pub = publicPart(p);
          const cur = get().profiles.find((x) => x.id === p.id);
          if (!cur || JSON.stringify(cur) !== JSON.stringify(pub)) get().upsertProfile(pub);
        },
        setAccountView: (view) => {
          const id = get().accountId;
          if (!id) return false;
          if (view === "organiser" && !mayOrganise(get().organiserRequests, id)) return false;
          rememberRole(view);
          set({ role: view });
          return true;
        },
        setArea: (area) => set({ area }),

        toggleSave: (kind, id) => {
          const list = get().saved[kind];
          const has = list.includes(id);
          set((s) => ({ saved: { ...s.saved, [kind]: has ? list.filter((x) => x !== id) : [...list, id] } }));
          if (!has && kind === "places") get().progressQuest("q-new", id);
          return !has;
        },

        addToCart: (productId, qty = 1) =>
          set((s) => {
            const line = s.cart.find((l) => l.productId === productId);
            return {
              cart: line
                ? s.cart.map((l) => (l.productId === productId ? { ...l, qty: Math.min(20, l.qty + qty) } : l))
                : [...s.cart, { productId, qty }],
            };
          }),
        setQty: (productId, qty) =>
          set((s) => ({ cart: qty <= 0 ? s.cart.filter((l) => l.productId !== productId) : s.cart.map((l) => (l.productId === productId ? { ...l, qty: Math.min(20, qty) } : l)) })),
        clearCart: () => set({ cart: [] }),

        submitOrder: ({ businessId, fulfilment, message }) => {
          const s = get();
          const lines = s.cart.filter((l) => (s.products.find((p) => p.id === l.productId) ?? seedProductById(l.productId))?.businessId === businessId);
          const total = lines.reduce((sum, l) => sum + (s.products.find((p) => p.id === l.productId)?.price ?? 0) * l.qty, 0);
          const enquiry: Enquiry = {
            id: uid("enq"),
            businessId,
            from: "Layla R. (you)",
            kind: "Order request",
            lines,
            message,
            fulfilment,
            at: nowISO(),
            status: "New",
            total,
          };
          set({ enquiries: [enquiry, ...s.enquiries], cart: s.cart.filter((l) => !lines.includes(l)) });
          const biz = businessById(businessId);
          if (!s.supportedBusinesses.includes(businessId)) {
            set({ supportedBusinesses: [...get().supportedBusinesses, businessId] });
            award(XP.supportBusiness, `Supported ${biz?.name ?? "a local business"}`);
          }
          if (biz?.homeBased) get().progressQuest("q-home", businessId);
          if (businessId === "b-qahwa") grantStamp("st-qahwa", XP.supportBusiness);
          get().notify({ kind: "market", title: "New order request", body: `${lines.length} item(s) requested for ${fulfilment.toLowerCase()} — AED ${total}.`, href: "/business#enquiries", roles: ["business"] });
          return enquiry;
        },

        sendQuestion: (businessId, message) => {
          set((s) => ({
            enquiries: [{ id: uid("enq"), businessId, from: "Layla R. (you)", kind: "Question", message, at: nowISO(), status: "New" }, ...s.enquiries],
          }));
          get().notify({ kind: "market", title: "New customer question", body: message.slice(0, 90), href: "/business#enquiries", roles: ["business"] });
        },

        toggleRsvp: (eventId) => {
          const s0 = get();
          const me = viewerFor(s0.role).userId;
          const ev = s0.events.find((e) => e.id === eventId);
          if (!ev) return false;
          const mine = s0.registrations.find((r) => r.eventId === eventId && r.userId === me && r.status !== "Cancelled");
          if (mine) {
            // cancelling: a Going place passes to the first person on the waiting list
            const next = mine.status === "Going" ? s0.registrations.filter((r) => r.eventId === eventId && r.status === "Waitlist").sort((a, b) => a.at.localeCompare(b.at))[0] : undefined;
            set((s) => ({
              registrations: s.registrations.map((r) => (r.id === mine.id ? { ...r, status: "Cancelled" } : next && r.id === next.id ? { ...r, status: "Going" } : r)),
              rsvps: s.rsvps.filter((x) => x !== eventId),
              events: s.events.map((e) => (e.id === eventId && mine.status === "Going" && !next ? { ...e, registered: Math.max(0, e.registered - 1) } : e)),
            }));
            if (next) get().notifyPerson(next.userId, { kind: "event", title: "You have a place", body: `A place opened up at ${ev.title}. You're now going.`, href: `/events/${eventId}` });
            return false;
          }
          if (ev.status !== "Published") return false;
          if (ev.registrationCloses && new Date(`${ev.registrationCloses}T23:59:59+04:00`) < DEMO_NOW) return false;
          if (new Date(ev.end) < DEMO_NOW) return false;
          const full = ev.registered >= ev.capacity;
          if (full && !ev.waitlist) return false;
          const status = full ? "Waitlist" : "Going";
          set((s) => ({
            registrations: [...s.registrations, { id: uid("rg"), eventId, userId: me, at: nowISO(), status }],
            rsvps: [...s.rsvps.filter((x) => x !== eventId), eventId],
            events: s.events.map((e) => (e.id === eventId && status === "Going" ? { ...e, registered: e.registered + 1 } : e)),
          }));
          if (status === "Going" && !get().xpLog.some((l) => l.label === `RSVP: ${ev.title}`)) {
            set((s) => ({ xp: s.xp + XP.rsvp, xpLog: [{ at: nowISO(), label: `RSVP: ${ev.title}`, amount: XP.rsvp }, ...s.xpLog] }));
          }
          return true;
        },

        checkIn: (eventId) => {
          const s = get();
          if (s.checkins.includes(eventId)) return;
          const ev = s.events.find((e) => e.id === eventId);
          set({ checkins: [...s.checkins, eventId] });
          award(XP.checkIn, `Checked in: ${ev?.title ?? "event"}`);
          get().progressQuest("q-event", eventId);
          const gotStamp = ev?.stampId ? grantStamp(ev.stampId) : false;
          if (!gotStamp) {
            set({ celebration: { kind: "quest", title: "Checked in", subtitle: `${ev?.title} — thanks for showing up for your community.`, xp: XP.checkIn } });
          }
        },

        recordShare: (eventId) => {
          set((s) => ({ shares: s.shares + 1 }));
          get().progressQuest("q-invite", eventId);
        },

        progressQuest: (questId, key) => {
          {
            // every tracked action is kept with its time, also after the built-in quest is done
            const a = get().activity[questId] ?? [];
            if (!a.some((x) => x.k === key)) set((st) => ({ activity: { ...st.activity, [questId]: [...a, { k: key, at: nowISO() }].slice(-200) } }));
          }
          const s = get();
          const quest = quests.find((q) => q.id === questId);
          if (!quest || s.questsDone.includes(questId)) return;
          const log = s.questLog[questId] ?? [];
          if (log.includes(key)) return;
          const next = [...log, key];
          set({ questLog: { ...s.questLog, [questId]: next } });
          if (next.length >= quest.target) {
            set({ questsDone: [...get().questsDone, questId] });
            award(quest.xp, `Quest complete: ${quest.title}`);
            if (!get().celebration) set({ celebration: { kind: "quest", title: "Quest complete", subtitle: quest.title, xp: quest.xp } });
          }
        },

        claimServerQuest: (id, title, points) => {
          if (get().questClaims.includes(id)) return false;
          set((st) => ({ questClaims: [...st.questClaims, id] }));
          award(points, `Quest complete: ${title}`);
          if (!get().celebration) set({ celebration: { kind: "quest", title: "Quest complete", subtitle: title, xp: points } });
          return true;
        },

        awardXP: award,

        redeem: (rewardId, cost) => {
          const s = get();
          if (s.xp - s.spent < cost) return null;
          const code = `HY-${rewardId.slice(3, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
          set({ spent: s.spent + cost, redeemed: [...s.redeemed, { rewardId, code, at: nowISO() }] });
          return code;
        },

        dismissCelebration: () => set({ celebration: null }),

        markRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
        markAllRead: () => {
          const me = currentUserId(get().role);
          const own = get().accountId;
          set((s) => ({ notifications: s.notifications.map((n) => (isMyNotification(n, s.role, me, !!own) ? { ...n, read: true } : n)) }));
        },
        notify: (n) => set((s) => ({ notifications: [{ ...n, id: uid("n"), at: nowISO(), read: false }, ...s.notifications] })),
        dismissNotification: (id) => set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
        clearReadNotifications: () => {
          const me = currentUserId(get().role);
          const own = get().accountId;
          set((s) => ({ notifications: s.notifications.filter((n) => !(n.read && isMyNotification(n, s.role, me, !!own))) }));
        },

        submitSighting: (sighting) => {
          set((s) => ({ sightings: [sighting, ...s.sightings] }));
          get().notify({ kind: "system", title: "New sighting awaiting review", body: sighting.title, href: "/admin/community?tab=sightings", roles: ["admin"] });
        },
        moderateSighting: (id, status, reason) => {
          const target = get().sightings.find((x) => x.id === id);
          set((s) => ({ sightings: s.sightings.map((x) => (x.id === id ? { ...x, status, rejectionReason: reason } : x)) }));
          if (!target) return;
          const mine = target.submittedBy === demoAccounts.member.userId;
          if (status === "Approved") {
            if (mine) get().notify({ kind: "sighting", title: "Your community discovery has been approved", body: `'${target.title}' is now on the map as Community submitted.`, href: `/map?sighting=${id}`, roles: ["member"] });
            else get().notify({ kind: "sighting", title: "New community sighting on the map", body: target.title, href: `/map?sighting=${id}&new=1`, roles: ["member"] });
            if (mine) {
              award(XP.sightingApproved, `Sighting approved: ${target.title}`);
              get().progressQuest("q-sighting", id);
              grantStamp("st-spotter", XP.sightingApproved);
            }
          } else if (status === "Rejected" && mine) {
            get().notify({ kind: "sighting", title: "Your discovery wasn't published", body: reason ?? "It didn't meet the community guidelines.", href: "/map", roles: ["member"] });
          }
        },
        verifySighting: (id) => set((s) => ({ sightings: s.sightings.map((x) => (x.id === id ? { ...x, trust: "Officially verified" } : x)) })),
        confirmSighting: (id) =>
          set((s) => ({
            sightings: s.sightings.map((x) => {
              if (x.id !== id || x.confirmedByMe) return x;
              const confirmations = x.confirmations + 1;
              const trust = x.trust === "Officially verified" ? x.trust : confirmations >= 3 ? "Community confirmed" : x.trust;
              return { ...x, confirmations, confirmedByMe: true, trust };
            }),
          })),

        upsertEvent: (e) => set((s) => ({ events: s.events.some((x) => x.id === e.id) ? s.events.map((x) => (x.id === e.id ? e : x)) : [e, ...s.events] })),
        updateEvent: (id, patch) => set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        moderateEvent: (id, approve) => {
          const ev = get().events.find((e) => e.id === id);
          set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, status: approve ? "Published" : "Rejected" } : x)) }));
          if (!ev) return;
          get().notifyPerson(ev.organiserId, {
            kind: "event",
            title: approve ? "Your event is published" : "Your event needs changes",
            body: approve ? `${ev.title} is now live in What's Happening and on the map.` : `${ev.title} wasn't approved. Check the moderator's note and resubmit.`,
            href: approve ? `/events/${id}` : `/organise/events/${id}`,
          });
          if (approve) {
            // people who follow the organiser or a business taking part hear about it
            const host = get();
            const organiser = userById(ev.organiserId)?.name ?? "An organiser you follow";
            notifyFollowers(host, "organiser", ev.organiserId, { kind: "event", title: `New event from ${organiser}`, body: ev.title, href: `/events/${id}` });
            for (const sp of ev.sponsors ?? [])
              notifyFollowers(host, "business", sp.businessId, { kind: "event", title: `${businessById(sp.businessId)?.name ?? "A business you follow"} is part of a new event`, body: ev.title, href: `/events/${id}` }, followersOf(host.follows, "organiser", ev.organiserId));
          }
          if (approve && ev.organiserId === demoAccounts.organiser.userId) {
            award(XP.organiseEvent, `Event published: ${ev.title}`);
            grantStamp("st-host", XP.organiseEvent);
          }
        },

        savePlan: (plan) => set((s) => ({ plans: { ...s.plans, [plan.eventId]: plan } })),
        setDraftMeta: (eventId, meta) => set((s) => ({ draftMeta: { ...s.draftMeta, [eventId]: meta } })),
        submitEventForReview: (eventId) => {
          const ev = get().events.find((e) => e.id === eventId);
          if (!ev || !canManageEvent(viewerFor(get().role), ev)) return;
          set((s) => ({ events: s.events.map((e) => (e.id === eventId ? { ...e, status: "Pending review" } : e)) }));
          if (ev) get().notify({ kind: "system", title: "Event submitted for review", body: `${ev.title} by ${userById(ev.organiserId)?.name ?? "an organiser"}.`, href: "/admin/community?tab=events", roles: ["admin"] });
        },

        upsertCollab: (c) => set((s) => ({ collaborations: s.collaborations.some((x) => x.id === c.id) ? s.collaborations.map((x) => (x.id === c.id ? c : x)) : [c, ...s.collaborations] })),
        setCollabStatus: (id, status, by, text) => {
          const c = get().collaborations.find((x) => x.id === id);
          set((s) => ({
            collaborations: s.collaborations.map((x) => (x.id === id ? { ...x, status, history: [...x.history, { at: nowISO(), by, text, kind: "status" as const, side: status === "Sent" || status === "Withdrawn" ? ("organiser" as const) : ("business" as const) }] } : x)),
          }));
          if (!c) return;
          const biz = businessById(c.businessId);
          const ev = get().events.find((e) => e.id === c.eventId);
          if (status === "Sent") {
            get().notify({ kind: "collab", title: "New collaboration request", body: `${by} invited ${biz?.name} to ${ev?.title}.`, href: `/proposals/${id}`, roles: ["business"] });
          }
          if (status === "Accepted" || status === "Declined" || status === "Countered") {
            get().notify({
              kind: "collab",
              title: status === "Accepted" ? "Your collaboration request has been accepted" : status === "Countered" ? "A business sent a counter-proposal" : "A collaboration request was declined",
              body: `${biz?.name} · ${ev?.title}${text ? ` — “${text}”` : ""}`,
              href: `/proposals/${id}`,
              roles: ["organiser"],
            });
            if (status === "Accepted" && ev) {
              const already = ev.sponsors.some((sp) => sp.businessId === c.businessId);
              if (!already) get().updateEvent(ev.id, { sponsors: [...ev.sponsors, { businessId: c.businessId, role: c.type }] });
            }
          }
        },

        upsertProduct: (p) => set((s) => ({ products: s.products.some((x) => x.id === p.id) ? s.products.map((x) => (x.id === p.id ? p : x)) : [p, ...s.products] })),
        setEnquiryStatus: (id, status) => set((s) => ({ enquiries: s.enquiries.map((x) => (x.id === id ? { ...x, status } : x)) })),

        moderateListing: (id, status, note) => {
          const l = get().listings.find((x) => x.id === id);
          if (!l || get().role !== "admin") return;
          set((s) => ({ listings: s.listings.map((x) => (x.id === id ? { ...x, status, note: note?.trim() || undefined, reviewedAt: nowISO() } : x)) }));
          get().logDemo(status === "Approved" ? "business.approve" : "business.reject", l.businessName, note);
        },
        resolveReport: (id, status) => set((s) => ({ reports: s.reports.map((x) => (x.id === id ? { ...x, status } : x)) })),
        dismissIdea: (id) => set((s) => ({ dismissedIdeas: [...s.dismissedIdeas, id] })),

        readGhafStory: (storyId, todayKey) => {
          const s = get();
          const story = storyById(storyId);
          if (!story) return;
          const firstRead = !s.ghaf.read.includes(storyId);
          const firstToday = !!todayKey && !s.ghaf.readDays.includes(todayKey);
          set({
            ghaf: {
              ...s.ghaf,
              read: firstRead ? [...s.ghaf.read, storyId] : s.ghaf.read,
              readDays: firstToday && todayKey ? [...s.ghaf.readDays, todayKey] : s.ghaf.readDays,
            },
          });
          if (firstToday) {
            award(XP.ghafLeaf, `Opened today's Ghaf leaf: ${story.title}`);
            get().progressQuest("q-ghaf-today", todayKey!);
            grantStamp("st-leaf", XP.ghafLeaf);
          }
          if (firstRead) {
            get().progressQuest("q-ghaf-stories", storyId);
            if (get().ghaf.read.length >= 10) grantStamp("st-storykeeper", 0);
          }
        },
        announceLeaf: (day, category) => {
          const s = get();
          const done = s.ghaf.notified ?? [];
          if (done.includes(day)) return false;
          set({ ghaf: { ...s.ghaf, notified: [...done.slice(-40), day] } });
          const title = both("notif.leaf.title");
          const body = both("notif.leaf.body", { cat: category.toLowerCase() });
          get().notify({ kind: "system", title: title.en, titleAr: title.ar, body: body.en, bodyAr: translate("ar", "notif.leaf.body", { cat: category }), href: "/ghaf", roles: ["member", "organiser", "business", "admin"] });
          return true;
        },
        setLeafAlerts: (on) => set((s) => ({ ghaf: { ...s.ghaf, notify: on } })),
        meetVisitor: (animalId) => {
          const s = get();
          if (s.ghaf.met.includes(animalId)) return;
          set({ ghaf: { ...s.ghaf, met: [...s.ghaf.met, animalId] } });
          get().progressQuest("q-wildlife", animalId);
          if (get().ghaf.met.length >= 5) grantStamp("st-wildlife", 0);
        },
        submitMemory: (m) => {
          set((s) => ({ memories: [m, ...s.memories] }));
          get().progressQuest("q-memory", m.id);
          get().notify({ kind: "system", title: "New Ghaf memory awaiting review", body: m.title, href: "/admin/community?tab=ghaf&memories=1", roles: ["admin"] });
        },
        moderateMemory: (id, status, note) => {
          const m = get().memories.find((x) => x.id === id);
          set((s) => ({ memories: s.memories.map((x) => (x.id === id ? { ...x, status, moderatorNote: note } : x)) }));
          if (!m || m.submittedBy !== demoAccounts.member.userId) return;
          const title =
            status === "Approved" ? "Your memory has joined the Ghaf tree" : status === "Needs changes" ? "Your memory needs a small change" : status === "Rejected" ? "Your memory wasn't published" : "Your memory is back in review";
          get().notify({ kind: "system", title, body: note ? `'${m.title}' — ${note}` : m.title, href: "/ghaf/journal#memories", roles: ["member"] });
          if (status === "Approved") {
            award(XP.ghafMemory, `Memory approved: ${m.title}`);
            grantStamp("st-roots", XP.ghafMemory);
          }
        },
        chooseCompanion: (userId, animalId) =>
          set((s) => {
            const prev = s.companions[userId];
            const next: Companion = prev ? { ...prev, animalId, chosenAt: nowISO() } : defaultCompanion(animalId, nowISO());
            return { companions: { ...s.companions, [userId]: next } };
          }),
        setCompanionItem: (userId, slot, itemId) =>
          set((s) => {
            const prev = s.companions[userId];
            if (!prev) return {};
            return { companions: { ...s.companions, [userId]: { ...prev, [slot]: itemId } } };
          }),

        submitContribution: (input) => {
          const flags = autoCheck({ title: input.title, description: input.description, honours: input.honours, hasPhoto: !!input.photo, hasAudio: !!input.audio });
          const c: Contribution = {
            ...input,
            id: uid("c"),
            status: flags.length ? "Needs review" : "Pending",
            flags,
            availability: "Available",
            submittedAt: nowISO(),
            sample: false,
          };
          const log: ModerationRecord = { id: uid("mr"), contributionId: c.id, reviewer: "system", decision: c.status, note: flags.join(", ") || undefined, at: c.submittedAt };
          set((s) => ({ contributions: [c, ...s.contributions], moderationLog: [log, ...s.moderationLog] }));
          const t = both("notif.contrib.review");
          get().notify({ kind: "system", title: t.en, titleAr: t.ar, body: c.title, bodyAr: c.title, href: "/admin/community?tab=sharing", roles: ["admin"] });
          return c;
        },
        moderateContribution: (id, decision, reviewer, note) => {
          const c = get().contributions.find((x) => x.id === id);
          if (!c) return;
          const at = nowISO();
          const approved = decision === "Approved";
          set((s) => ({
            contributions: s.contributions.map((x) =>
              x.id === id
                ? {
                    ...x,
                    status: decision,
                    moderatorNote: note || undefined,
                    approvedAt: approved ? (x.approvedAt ?? at) : x.approvedAt,
                    // the leaf id is assigned once and kept, so the leaf stays in the same place on the tree
                    leafId: approved ? (x.leafId ?? leafIdFor(x)) : x.leafId,
                    availability: decision === "Archived" ? "Archived" : x.availability,
                  }
                : x,
            ),
            moderationLog: [{ id: uid("mr"), contributionId: id, reviewer, decision, note: note || undefined, at }, ...s.moderationLog],
          }));
          // notifications are per demo role; only the member persona's own contributions notify them
          if (!c.contributorId || c.contributorId !== currentUserId("member")) return;
          const key: Key = approved ? "notif.contrib.approved" : decision === "Needs review" ? "notif.contrib.needs" : decision === "Rejected" ? "notif.contrib.rejected" : "notif.contrib.archived";
          const title = both(key);
          const branchEn = translate("en", branchOf(c.category).label);
          const branchAr = translate("ar", branchOf(c.category).label);
          const body = approved
            ? { en: translate("en", "notif.contrib.approvedBody", { title: c.title, branch: branchEn }), ar: translate("ar", "notif.contrib.approvedBody", { title: c.title, branch: branchAr }) }
            : { en: note ? `'${c.title}': ${note}` : c.title, ar: note ? `«${c.title}»: ${note}` : c.title };
          get().notify({ kind: "system", title: title.en, titleAr: title.ar, body: body.en, bodyAr: body.ar, href: approved ? `/ghaf/sharing?c=${c.id}` : "/ghaf/sharing/new#mine", roles: ["member"] });
        },
        sendInterest: (contributionId, userId, message) => {
          const c = get().contributions.find((x) => x.id === contributionId);
          if (!c || c.status !== "Approved") return;
          const req: InterestRequest = { id: uid("in"), contributionId, userId, message: message.trim().slice(0, 600), contact: c.contact, status: "Sent", at: nowISO() };
          set((s) => ({
            interests: [req, ...s.interests],
            contributions: s.contributions.map((x) => (x.id === contributionId && x.availability === "Available" ? { ...x, availability: "Interest received" } : x)),
          }));
          if (c.contributorId && c.contributorId !== userId && c.contributorId === currentUserId("member")) {
            const title = both("notif.interest", { title: c.title });
            const sender = demoNameFor(userId);
            const body = both("notif.interestBody", { name: sender });
            get().notify({ kind: "collab", title: title.en, titleAr: title.ar, body: body.en, bodyAr: body.ar, href: `/ghaf/sharing?c=${c.id}`, roles: ["member"] });
          }
        },
        withdrawInterest: (id) => set((s) => ({ interests: s.interests.map((x) => (x.id === id ? { ...x, status: "Withdrawn" } : x)) })),
        setAvailability: (id, availability) => set((s) => ({ contributions: s.contributions.map((x) => (x.id === id ? { ...x, availability } : x)) })),
        markLeavesGrown: (leafIds) =>
          set((s) => {
            const add = leafIds.filter((l) => !s.grownLeaves.includes(l));
            return add.length ? { grownLeaves: [...s.grownLeaves, ...add] } : {};
          }),
        saveCompanion3d: (userId, c) =>
          set((s) => {
            const prev = s.companion3d[userId];
            const at = nowISO();
            return { companion3d: { ...s.companion3d, [userId]: { ...c, createdAt: prev?.createdAt ?? at, updatedAt: at } } };
          }),

        ...eventsActions(set as never, get as never),
        ...socialActions(set as never, get as never),
        ...demoActions(set as never, get as never),

        resetDemo: () => set({ ...initialState() }),
      };
    },
    {
      name: "hayya-demo-v1",
      version: 3,
      // v2: the old draft event became an event-draft record; registrations replace bare rsvp ids
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<State>;
        if (version < 2) {
          const fresh = eventsInitial();
          const rest = { ...(p as Partial<State> & { fundraisers?: unknown }) };
          delete rest.fundraisers;
          return { ...rest, ...fresh, events: (p.events ?? seedEventsList()).filter((e) => e.id !== "ev-souq-draft") } as State & Actions;
        }
        if (version < 3) {
          // v3: sample activity (chats, messages, ideas, organiser requests, decisions) for devices that already had the demo world
          const add = <T extends { id: string }>(cur: T[] | undefined, seed: T[]) => [...(cur ?? []), ...seed.filter((x) => !(cur ?? []).some((c) => c.id === x.id))];
          const fresh = { ...eventsInitial(), ...socialInitial(), ...demoInitial() };
          Object.assign(p, {
            chat: add(p.chat, fresh.chat).sort((a, b) => a.at.localeCompare(b.at)),
            chatReports: add(p.chatReports, fresh.chatReports),
            registrations: add(p.registrations, fresh.registrations),
            dmThreads: add(p.dmThreads, fresh.dmThreads),
            follows: add(p.follows, fresh.follows),
            dms: add(p.dms, fresh.dms),
            organiserRequests: add(p.organiserRequests, fresh.organiserRequests),
            localIdeas: add(p.localIdeas, fresh.localIdeas),
            demoLog: add(p.demoLog, fresh.demoLog),
            memories: add(p.memories as GhafMemory[] | undefined, seedMemories),
          });
        }
        return p as State & Actions;
      },
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => {
        // role is kept per tab (see rememberRole) so two tabs can be two people without fighting over it
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { celebration, role, accountId, ...rest } = s;
        return rest;
      },
    },
  ),
);

// Shared profiles of personal accounts become known people for userById (names on messages, followers, events).
registerAccountProfiles(useHayya.getState().profiles);
useHayya.subscribe((s, prev) => {
  if (s.profiles !== prev.profiles) registerAccountProfiles(s.profiles);
});

const ROLE_KEY = "hayya-role";
const ROLES: Role[] = ["member", "organiser", "business", "admin"];
function rememberRole(role: Role) {
  try {
    sessionStorage.setItem(ROLE_KEY, role);
    localStorage.setItem(ROLE_KEY, role);
  } catch {}
}
/** This tab's persona: its own choice, else the last one chosen on this device. */
export function storedRole(): Role | null {
  try {
    const r = sessionStorage.getItem(ROLE_KEY) ?? localStorage.getItem(ROLE_KEY);
    return r && ROLES.includes(r as Role) ? (r as Role) : null;
  } catch {
    return null;
  }
}

function demoNameFor(userId: string) {
  return userById(userId)?.name.split(" ")[0] ?? "A Hayya member";
}

/** Approved contributions plus approved journal memories: everything that has a community leaf on the tree. */
export function publicContributions(s: Pick<State, "contributions" | "memories">): Contribution[] {
  return [...s.contributions.filter((c) => c.status === "Approved"), ...s.memories.filter((m) => m.status === "Approved").map(memoryAsContribution)];
}

/** Current persona for the active role. */
export function currentUserId(role: Role, accountId: string | null = getActiveAccountId()) {
  // Components pass the store's accountId so hydration sees the same value the server rendered.
  // your own account acts as a member or (once approved) an organiser; demo personas never have an accountId
  return (role === "member" || role === "organiser" ? accountId : null) ?? demoAccounts[role].userId;
}
