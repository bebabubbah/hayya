"use client";

import { create } from "zustand";
import { api } from "@/lib/platform";
import { NOTIFICATION_CATEGORIES, prefsFor, type NotificationCategory, type PlatformRole, type Prefs } from "@/lib/roles";
import type { Role } from "@/lib/types";

/** The app's view (member, organiser, business, admin) as a notification role. */
export const platformRole = (r: Role): PlatformRole => (r === "member" ? "resident" : r === "admin" ? "moderator" : r);

const LOCAL = "hayya-notification-prefs-v1";

interface PrefsState {
  /** whose prefs are loaded: an account id, or "device" for demo personas */
  owner: string | null;
  roles: PlatformRole[];
  prefs: Partial<Record<PlatformRole, Prefs>>;
  categories: Partial<Record<PlatformRole, NotificationCategory[]>>;
  load: (accountId: string | null, demoRole: PlatformRole) => Promise<void>;
  set: (role: PlatformRole, id: string, on: boolean) => Promise<void>;
}

const readLocal = (): Partial<Record<PlatformRole, Prefs>> => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL) ?? "{}");
  } catch {
    return {};
  }
};

/**
 * Notification switches. Own accounts keep them on the server, one set per role, so switching view keeps the
 * other role's choices. Demo personas keep them on this device.
 */
export const useNotificationPrefs = create<PrefsState>()((set, get) => ({
  owner: null,
  roles: [],
  prefs: {},
  categories: {},
  load: async (accountId, demoRole) => {
    const owner = accountId ?? "device";
    if (accountId) {
      try {
        const r = await api<{ roles: PlatformRole[]; prefs: Record<PlatformRole, Prefs>; categories: Record<PlatformRole, NotificationCategory[]> }>("/api/notifications/prefs");
        set({ owner, roles: r.roles, prefs: r.prefs, categories: r.categories });
        return;
      } catch {
        // fall back to defaults below
      }
    }
    const stored = readLocal();
    const roles: PlatformRole[] = [demoRole];
    set({ owner, roles, prefs: Object.fromEntries(roles.map((r) => [r, prefsFor(r, stored[r])])), categories: Object.fromEntries(roles.map((r) => [r, NOTIFICATION_CATEGORIES[r]])) });
  },
  set: async (role, id, on) => {
    const prev = get().prefs;
    const next = { ...prev, [role]: { ...(prev[role] ?? prefsFor(role, {})), [id]: on } };
    set({ prefs: next });
    if (get().owner && get().owner !== "device") {
      try {
        await api("/api/notifications/prefs", { method: "PUT", body: { role, prefs: next[role] } });
      } catch (e) {
        set({ prefs: prev });
        throw e;
      }
    } else {
      localStorage.setItem(LOCAL, JSON.stringify({ ...readLocal(), [role]: next[role] }));
    }
  },
}));

/** Whether a category is switched on (unknown categories always show). */
export function allowed(prefs: Partial<Record<PlatformRole, Prefs>>, role: PlatformRole, category: string | null) {
  if (!category) return true;
  const p = prefs[role];
  return p ? p[category] !== false : true;
}
