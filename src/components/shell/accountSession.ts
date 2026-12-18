"use client";

import { useHayya } from "@/store/useHayya";
import { colorFor, isHomeArea } from "@/lib/account";
import { markSignedIn } from "@/lib/session";
import { markIntroSeen } from "@/lib/intro";
import { useAccount, type PlatformAccount } from "@/lib/platform";
import type { HomeArea } from "@/lib/types";

/**
 * Make the rest of the app act as this server account.
 * Residents and organisers become a personal account (their public profile is shared like before), so follows,
 * RSVPs, chats and organiser requests all work. Business accounts get the business workspace. Administrators get
 * the moderation workspace.
 */
export function applyAccount(a: PlatformAccount) {
  useAccount.getState().set(a);
  markSignedIn();
  markIntroSeen();
  const st = useHayya.getState();
  if (a.isAdmin) {
    if (st.role !== "admin") st.setRole("admin");
    return;
  }
  if (a.kind === "business") {
    if (st.role !== "business" || st.accountId) st.setRole("business");
    return;
  }
  const area: HomeArea = isHomeArea(a.area) ? a.area : "Abu Dhabi city";
  if (st.accountId !== a.id) {
    st.signInAccount({ id: a.id, name: a.name, area, color: colorFor(a.id), joined: a.joined ?? new Date().toISOString().slice(0, 10) });
    // an approved organiser starts in the organiser view; they can switch back from the menu
    if (a.isOrganiser) st.setAccountView("organiser");
  }
}

/** Where an account lands after signing in. */
export function landingFor(a: PlatformAccount, created: boolean) {
  if (a.isAdmin) return "/admin";
  if (a.kind === "business") return created ? "/business/setup" : "/business";
  if (a.isOrganiser) return "/organise";
  if (a.kind === "organiser" || (a.organiserStatus && a.organiserStatus !== "approved")) return created ? "/profile/organiser" : "/";
  return "/";
}
