// Demo sign-in. There are no real accounts: the four demo personas each have a sample email, and signing in
// with one of them picks that persona. Whether this device is signed in is kept in localStorage only;
// nothing is sent to a server and no password is stored or checked against anything.
import type { Role } from "./types.ts";

const KEY = "hayya-signed-in";

/** Sample sign-in emails for the demo personas, in the order they are shown. */
export const DEMO_LOGINS: { role: Role; email: string }[] = [
  { role: "organiser", email: "omar@hayya.demo" },
  { role: "business", email: "fatima@hayya.demo" },
  { role: "member", email: "layla@hayya.demo" },
  { role: "admin", email: "aisha@hayya.demo" },
];

/** Where each persona lands after signing in or switching. */
export const ROLE_LANDING: Record<Role, string> = {
  member: "/",
  organiser: "/organise",
  business: "/business",
  admin: "/admin",
};

/** The demo persona for an email, or null. Case and surrounding spaces are ignored. */
export function roleForEmail(email: string): Role | null {
  const e = email.trim().toLowerCase();
  return DEMO_LOGINS.find((d) => d.email === e)?.role ?? null;
}

export type SignInResult = { ok: true; role: Role } | { ok: false; error: "email" | "password" | "account" };

/** Checks the form the way a real sign-in would, but only against the demo accounts. */
export function checkSignIn(email: string, password: string): SignInResult {
  const e = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { ok: false, error: "email" };
  if (password.length === 0) return { ok: false, error: "password" };
  const role = roleForEmail(e);
  return role ? { ok: true, role } : { ok: false, error: "account" };
}

/** Only same-site paths are allowed as a return address after sign-in. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/signin")) return null;
  return next;
}

export function isSignedIn() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

export function markSignedIn() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* storage unavailable: the sign-in screen simply shows again next time */
  }
}

export function markSignedOut() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
