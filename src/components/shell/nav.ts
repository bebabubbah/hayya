import { Award, HandCoins, CalendarDays, CalendarRange, HandHeart, Home, Leaf, Map, MessagesSquare, MountainSnow, ShieldCheck, ShoppingBag, Sparkles, Store, UserRound, UsersRound, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/types";
import type { Key } from "@/lib/i18n";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  /** Translation keys for label and short label. */
  k: Key;
  ks: Key;
  icon: LucideIcon;
  match: (p: string) => boolean;
  /** shown with more weight (Organise) */
  prominent?: boolean;
}

const item = (href: string, k: Key, ks: Key, icon: LucideIcon, match: (p: string) => boolean, prominent?: boolean): NavItem => ({ href, label: k, short: ks, k, ks, icon, match, prominent });

const home = item("/", "nav.home", "nav.home", Home, (p) => p === "/");
const events = item("/events", "nav.events", "nav.events.short", CalendarDays, (p) => p.startsWith("/events"));
const organise = item("/organise", "nav.organise", "nav.organise", Sparkles, (p) => p.startsWith("/organise") || p.startsWith("/proposals"), true);
const map = item("/map", "nav.map", "nav.map.short", Map, (p) => p.startsWith("/map"));
const market = item("/market", "nav.market", "nav.market.short", ShoppingBag, (p) => p.startsWith("/market"));
const community = item("/community", "nav.community", "nav.community", UsersRound, (p) => p.startsWith("/community"));
const chats = item("/chats", "nav.chats", "nav.chats", MessagesSquare, (p) => p.startsWith("/chats") || p.startsWith("/messages"));
const profile = item("/profile", "nav.profile", "nav.profile", UserRound, (p) => p.startsWith("/profile"));

export const primaryNav: NavItem[] = [home, events, organise, market, chats, profile];

const funding = item("/organise/funding", "nav.funding", "nav.funding.short", HandCoins, (p) => p.startsWith("/organise/funding"));

/** Everything else, listed under "More to explore" (still one click away). */
export const moreNav: NavItem[] = [
  funding,
  map,
  community,
  item("/journey", "nav.journey", "nav.journey.short", MountainSnow, (p) => p.startsWith("/journey")),
  item("/ghaf", "nav.ghaf", "nav.ghaf.short", Leaf, (p) => p.startsWith("/ghaf") && !p.startsWith("/ghaf/sharing") && !p.startsWith("/ghaf/roots")),
  item("/ghaf/sharing", "nav.sharing", "nav.sharing.short", HandHeart, (p) => p.startsWith("/ghaf/sharing") || p.startsWith("/ghaf/roots")),
  item("/play", "nav.play", "nav.play", Award, (p) => p.startsWith("/play")),
];

export const workspaceNav: Record<Role, NavItem | null> = {
  member: null,
  organiser: item("/organise/events", "nav.myEvents", "nav.myEvents", CalendarRange, (p) => p.startsWith("/organise/events")),
  business: item("/business", "nav.studio", "nav.studio.short", Store, (p) => p.startsWith("/business")),
  admin: item("/admin", "nav.moderation", "nav.moderation.short", ShieldCheck, (p) => p.startsWith("/admin")),
};

/**
 * The menu for each role. Organise is the organiser's main tool. Residents don't get it in the menu: they
 * apply to organise from their profile. Moderators review things from Moderation, so the resident games
 * (Sand to Stars, Ghaf Tree, Play, Sharing Circle) and funding aren't in their menu. The pages still exist.
 */
export function navFor(role: Role): { primary: NavItem[]; more: NavItem[] } {
  if (role === "organiser") return { primary: primaryNav, more: moreNav };
  if (role === "admin") return { primary: [home, events, market, chats, profile], more: [map, community] };
  return { primary: [home, events, map, market, chats, profile], more: moreNav.filter((i) => i !== map && i !== funding || (role === "business" && i === funding)) };
}

/** Bottom tabs on phones (a More button follows). Organise sits in the middle for organisers. */
export const mobileNav = (role: Role): NavItem[] => {
  const ws = workspaceNav[role];
  if (role === "organiser") return [home, events, organise, chats, map];
  return [home, events, market, chats, role === "business" || role === "admin" ? ws! : map];
};

/** The tour's name for a menu item, e.g. "nav-events". */
export const tourId = (href: string) => `nav-${href === "/" ? "home" : href.split("/").filter(Boolean).pop()}`;
