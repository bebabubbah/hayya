// Your own account. There is no account server in this prototype, so an account lives on the device that made it:
// a permanent id (a UUID, made once and never changed), a display name, a town and a sign-in email and password.
// Only the public part (id, display name, town, colour, joined date) is shared, through /api/sync, so other people
// can see who they follow and who wrote to them. The email and the password hash never leave the device.
import type { Area, DhafraTown, Elsewhere, HomeArea } from "./types.ts";
import { AREA_NAMES } from "../data/uae.ts";
import { newUserId } from "./ids.ts";
import { hasPersonalInfo } from "./moderation.ts";

/** Al Dhafra's towns (part of Abu Dhabi). */
export const TOWNS: DhafraTown[] = ["Liwa", "Madinat Zayed", "Mirfa", "Ruwais", "Ghayathi", "Sila", "Delma", "Sir Bani Yas", "Jebel Dhanna"];

/** Emirate-level homes from before areas were listed for every emirate; kept so older accounts stay valid. */
export const ELSEWHERE: Elsewhere[] = ["Abu Dhabi city", "Al Ain", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"];

/** Every home a person can pick when they sign up: any listed area in the seven emirates. */
export const HOME_AREAS: HomeArea[] = [...new Set([...(AREA_NAMES as Area[]), ...ELSEWHERE])];

export const isHomeArea = (a: unknown): a is HomeArea => typeof a === "string" && HOME_AREAS.includes(a as HomeArea);

/** Lives in one of Al Dhafra's towns. */
export const livesInDhafra = (a: HomeArea | undefined) => !!a && (TOWNS as string[]).includes(a);

/** What other people see about an account. Shared. */
export interface PublicProfile {
  id: string;
  name: string;
  area: HomeArea;
  color: string;
  joined: string;
}

/** The whole account, on this device only. */
export interface PersonalAccount extends PublicProfile {
  email: string;
  passHash: string;
}

export interface NewAccountInput {
  name: string;
  email: string;
  password: string;
  area: string;
}

export type AccountError = "name" | "nameDetails" | "email" | "password" | "area";

const COLORS = ["#c2643f", "#6b7446", "#6f8a6a", "#c9912a", "#2f3650", "#a8512f", "#555d36", "#8a4125"];

/** The form's problems, field by field. Empty when the account can be made. */
export function validateNewAccount(i: NewAccountInput): AccountError[] {
  const out: AccountError[] = [];
  const name = i.name.trim();
  if (name.length < 2 || name.length > 40) out.push("name");
  else if (hasPersonalInfo(name) || /@|https?:|www\./i.test(name)) out.push("nameDetails");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.email.trim())) out.push("email");
  if (i.password.length < 6) out.push("password");
  if (!isHomeArea(i.area)) out.push("area");
  return out;
}

/** The shared part of an account. */
export const publicPart = (a: PublicProfile): PublicProfile => ({ id: a.id, name: a.name, area: a.area, color: a.color, joined: a.joined });

/** A shared profile record is well formed (used by the server before it stores one). */
export function isValidProfile(p: unknown): p is PublicProfile {
  const r = p as Partial<PublicProfile> | null;
  return (
    !!r &&
    typeof r.id === "string" &&
    /^u-[0-9a-f-]{36}$/.test(r.id) &&
    typeof r.name === "string" &&
    r.name.trim().length >= 2 &&
    r.name.length <= 40 &&
    !hasPersonalInfo(r.name) &&
    isHomeArea(r.area) &&
    typeof r.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(r.color) &&
    typeof r.joined === "string" &&
    Object.keys(r).every((k) => ["id", "name", "area", "color", "joined"].includes(k))
  );
}

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The password is kept only as a hash salted with the account id. */
export const hashPassword = (accountId: string, password: string) => sha256(`hayya:${accountId}:${password}`);

/** A stable colour for an account id (used for its avatar). */
export function colorFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export async function makeAccount(i: NewAccountInput, today = new Date()): Promise<PersonalAccount> {
  const id = newUserId();
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return {
    id,
    name: i.name.trim().replace(/\s+/g, " "),
    area: i.area as HomeArea,
    color: COLORS[h % COLORS.length],
    joined: today.toISOString().slice(0, 10),
    email: i.email.trim().toLowerCase(),
    passHash: await hashPassword(id, i.password),
  };
}

export async function passwordMatches(a: PersonalAccount, password: string) {
  return (await hashPassword(a.id, password)) === a.passHash;
}

// ── Storage on this device ─────────────────────────────────────────

const ACCOUNT_KEY = "hayya-account";
const ACTIVE_KEY = "hayya-as-account";

export function loadAccount(): PersonalAccount | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const a = JSON.parse(raw) as PersonalAccount;
    return a && typeof a.id === "string" && typeof a.passHash === "string" ? a : null;
  } catch {
    return null;
  }
}

export function saveAccount(a: PersonalAccount) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(a));
  } catch {}
}

/** Whether this tab is signed in as the device's own account (rather than a demo persona). */
export function storedAccountActive(): boolean {
  try {
    return (sessionStorage.getItem(ACTIVE_KEY) ?? localStorage.getItem(ACTIVE_KEY)) === "1";
  } catch {
    return false;
  }
}

export function rememberAccountActive(active: boolean) {
  try {
    sessionStorage.setItem(ACTIVE_KEY, active ? "1" : "0");
    localStorage.setItem(ACTIVE_KEY, active ? "1" : "0");
  } catch {}
}
