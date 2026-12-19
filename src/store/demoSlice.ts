// The demo world's own moderation records: what the demo moderator decided (with reasons), quests they run,
// chats they closed or members they removed, and anonymous ideas from demo residents. Saved on this device
// with the rest of the demo world. Signed-in accounts use the server versions of all of these.
import type { AppNotification, Role } from "@/lib/types";
import { checkIdea, checkQuest, type IdeaInput, type IdeaStatus, type QuestInput, type QuestLike, type QuestStatus } from "@/lib/roles";
import { newId } from "@/lib/ids";
import { userById } from "@/data/users";
import { viewerFor } from "./eventsSlice";
import { seedDemoLog, seedIdeas } from "@/data/demoSeeds";

export interface DemoLogEntry {
  id: string;
  actor: string;
  /** Same action names as the server audit log, e.g. "business.approve". */
  action: string;
  /** What it was about, in words (a business name, an event title). */
  target: string;
  reason?: string;
  at: string;
}

export type DemoQuest = QuestLike & { createdAt: string; updatedAt: string };

export interface LocalIdea extends IdeaInput {
  id: string;
  status: IdeaStatus;
  note?: string;
  at: string;
  /** Who suggested it. Only used for "your ideas"; never shown to organisers. */
  by: string;
  /** Organisers who marked it as something they are considering. */
  considering: string[];
  /** Organisers who saved it for later. */
  saved: string[];
}

export interface DemoState {
  demoLog: DemoLogEntry[];
  demoQuests: DemoQuest[];
  /** Event chats a moderator closed. */
  chatClosed: string[];
  /** eventId → people a moderator removed from that chat. */
  chatRemoved: Record<string, string[]>;
  /** eventId → people a moderator added to that chat. */
  chatAdded: Record<string, string[]>;
  localIdeas: LocalIdea[];
  /** The sample weekly quests were added (they need today's date, so they're added in the browser). */
  questsSeeded: boolean;
}

export type QuestSave = { ok: true } | { ok: false; errors: Record<string, string> };

export interface DemoActions {
  logDemo: (action: string, target: string, reason?: string) => void;
  saveDemoQuest: (input: QuestInput, status: QuestStatus, id?: string) => QuestSave;
  setDemoQuestStatus: (id: string, status: QuestStatus) => QuestSave;
  setChatClosed: (eventId: string, closed: boolean, reason?: string) => void;
  setChatMember: (eventId: string, userId: string, member: boolean, reason?: string) => void;
  submitLocalIdea: (input: IdeaInput) => { ok: true } | { ok: false; errors: Record<string, string> };
  moderateLocalIdea: (id: string, status: IdeaStatus, note?: string) => void;
  markLocalIdea: (id: string, key: "considering" | "saved") => void;
  /** Adds two sample quests running this week, once. */
  seedDemoQuests: () => void;
}

interface Host extends DemoState {
  role: Role;
  events: { id: string; title: string; organiserId: string }[];
  notify: (n: Omit<AppNotification, "id" | "at" | "read">) => void;
  notifyPerson: (userId: string, n: Omit<AppNotification, "id" | "at" | "read" | "roles">) => void;
}
type Set = (p: Partial<Host> | ((s: Host) => Partial<Host>)) => void;
type Get = () => Host;

const nowISO = () => new Date().toISOString();

export const demoInitial = (): DemoState => ({ demoLog: seedDemoLog, demoQuests: [], chatClosed: [], chatRemoved: {}, chatAdded: {}, localIdeas: seedIdeas, questsSeeded: false });

/** Whether a moderator let this person into (or out of) an event chat. null: no moderator decision. */
export function chatAccess(s: Pick<DemoState, "chatClosed" | "chatRemoved" | "chatAdded">, eventId: string, userId: string): "closed" | "removed" | "added" | null {
  if (s.chatClosed.includes(eventId)) return "closed";
  if ((s.chatRemoved[eventId] ?? []).includes(userId)) return "removed";
  if ((s.chatAdded[eventId] ?? []).includes(userId)) return "added";
  return null;
}

export function demoActions(set: Set, get: Get): DemoActions {
  const me = () => viewerFor(get().role);
  const isMod = () => get().role === "admin";
  const actor = () => userById(me().userId)?.name ?? "Moderator";
  const eventTitle = (id: string) => get().events.find((e) => e.id === id)?.title ?? "Event chat";

  const actions: DemoActions = {
    logDemo: (action, target, reason) => {
      if (!isMod()) return;
      const entry: DemoLogEntry = { id: newId("dl"), actor: actor(), action, target, reason: reason?.trim() || undefined, at: nowISO() };
      set((s) => ({ demoLog: [entry, ...s.demoLog].slice(0, 300) }));
    },

    saveDemoQuest: (input, status, id) => {
      if (!isMod()) return { ok: false, errors: { title: "Only moderators can change quests." } };
      const others = get().demoQuests.filter((q) => q.id !== id);
      const r = checkQuest(input, others, status === "published", id);
      if (!r.ok) return r;
      const at = nowISO();
      const prev = get().demoQuests.find((q) => q.id === id);
      const q: DemoQuest = { ...r.value, id: prev?.id ?? newId("dq"), status, createdAt: prev?.createdAt ?? at, updatedAt: at };
      set((s) => ({ demoQuests: prev ? s.demoQuests.map((x) => (x.id === q.id ? q : x)) : [q, ...s.demoQuests] }));
      actions.logDemo(prev ? (status === "published" && prev.status !== "published" ? "quest.publish" : "quest.edit") : status === "published" ? "quest.publish" : "quest.create", q.title);
      return { ok: true };
    },

    setDemoQuestStatus: (id, status) => {
      const q = get().demoQuests.find((x) => x.id === id);
      if (!q || !isMod()) return { ok: false, errors: {} };
      if (status === "published") {
        const r = checkQuest(q, get().demoQuests.filter((x) => x.id !== id), true, id);
        if (!r.ok) return r;
      }
      set((s) => ({ demoQuests: s.demoQuests.map((x) => (x.id === id ? { ...x, status, updatedAt: nowISO() } : x)) }));
      actions.logDemo(status === "published" ? "quest.publish" : status === "archived" ? "quest.archive" : "quest.unpublish", q.title);
      return { ok: true };
    },

    setChatClosed: (eventId, closed, reason) => {
      if (!isMod()) return;
      set((s) => ({ chatClosed: closed ? [...new Set([...s.chatClosed, eventId])] : s.chatClosed.filter((x) => x !== eventId) }));
      actions.logDemo(closed ? "chat.close" : "chat.reopen", eventTitle(eventId), reason);
    },

    setChatMember: (eventId, userId, member, reason) => {
      if (!isMod()) return;
      set((s) => {
        const removed = s.chatRemoved[eventId] ?? [];
        const added = s.chatAdded[eventId] ?? [];
        return member
          ? { chatRemoved: { ...s.chatRemoved, [eventId]: removed.filter((x) => x !== userId) }, chatAdded: { ...s.chatAdded, [eventId]: [...new Set([...added, userId])] } }
          : { chatRemoved: { ...s.chatRemoved, [eventId]: [...new Set([...removed, userId])] }, chatAdded: { ...s.chatAdded, [eventId]: added.filter((x) => x !== userId) } };
      });
      const who = userById(userId)?.name ?? "A member";
      actions.logDemo(member ? "chat.add_member" : "chat.remove_member", `${who} · ${eventTitle(eventId)}`, reason);
      get().notifyPerson(
        userId,
        member
          ? { kind: "system", title: "You were added to an event chat", body: eventTitle(eventId), href: `/chats/${eventId}` }
          : { kind: "system", title: "A moderator removed you from an event chat", body: reason?.trim() || eventTitle(eventId), href: "/chats" },
      );
    },

    submitLocalIdea: (input) => {
      const r = checkIdea(input);
      if (!r.ok) return r;
      const idea: LocalIdea = { ...r.value, id: newId("li"), status: "pending", at: nowISO(), by: me().userId, considering: [], saved: [] };
      set((s) => ({ localIdeas: [idea, ...s.localIdeas] }));
      get().notify({ kind: "system", title: "New event idea to review", body: idea.title, href: "/admin/community?tab=ideas", roles: ["admin"] });
      return { ok: true };
    },

    moderateLocalIdea: (id, status, note) => {
      if (!isMod()) return;
      const idea = get().localIdeas.find((x) => x.id === id);
      if (!idea) return;
      set((s) => ({ localIdeas: s.localIdeas.map((x) => (x.id === id ? { ...x, status, note: note?.trim() || undefined } : x)) }));
      actions.logDemo(status === "approved" ? "idea.approve" : status === "removed" ? "idea.remove" : "idea.reject", idea.title, note);
      if (status === "approved") get().notify({ kind: "idea", title: "A new event idea from the community", body: idea.title, href: "/organise/ideas", roles: ["organiser"] });
      get().notifyPerson(
        idea.by,
        status === "approved"
          ? { kind: "system", title: "Your idea is visible to organisers", body: idea.title, href: "/ideas" }
          : { kind: "system", title: "Your idea wasn't published", body: note?.trim() || idea.title, href: "/ideas" },
      );
    },

    seedDemoQuests: () => {
      if (get().questsSeeded) return;
      const day = (n: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date(Date.now() + n * 86_400_000));
      const at = nowISO();
      const q = (id: string, title: string, description: string, activity: DemoQuest["activity"], target: number, points: number): DemoQuest => ({ id, title, description, activity, target, points, startsOn: day(-2), endsOn: day(5), status: "published", createdAt: at, updatedAt: at });
      set((s) => ({
        questsSeeded: true,
        demoQuests: [q("dq-seed-1", "Weekend explorer", "Save three new places on the map this week.", "places", 3, 150), q("dq-seed-2", "Support local makers", "Open two home-business storefronts in the marketplace.", "businesses", 2, 100), ...s.demoQuests],
      }));
    },

    markLocalIdea: (id, key) => {
      const uid = me().userId;
      set((s) => ({ localIdeas: s.localIdeas.map((x) => (x.id === id ? { ...x, [key]: (x[key] ?? []).includes(uid) ? x[key].filter((u) => u !== uid) : [...(x[key] ?? []), uid] } : x)) }));
    },
  };
  return actions;
}
