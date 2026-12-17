import type { User } from "@/lib/types";

// All people below are fictional prototype personas.
export const users: User[] = [
  {
    id: "u-layla",
    name: "Layla Rashid",
    handle: "layla.explores",
    role: "member",
    area: "Madinat Zayed",
    age: 22,
    bio: "Weekend explorer, amateur photographer and permanent hunter of the best karak in Al Dhafra.",
    color: "#c2643f",
    interests: ["photography", "outdoors", "food", "heritage"],
    xp: 1240,
    joined: "2026-03-02",
  },
  {
    id: "u-omar",
    name: "Omar Saif",
    handle: "omar.makes",
    role: "organiser",
    area: "Madinat Zayed",
    age: 19,
    bio: "Engineering student who started organising desert stargazing nights for friends — now runs them for the whole community.",
    color: "#6b7446",
    interests: ["astronomy", "outdoors", "youth", "entrepreneurship"],
    xp: 3180,
    joined: "2025-11-18",
    skills: ["Logistics", "Astronomy", "Volunteer coordination"],
  },
  {
    id: "u-maryam",
    name: "Maryam Khalfan",
    handle: "maryam.markets",
    role: "organiser",
    area: "Mirfa",
    age: 21,
    bio: "Design graduate building a home for young makers to sell their first products.",
    color: "#a8512f",
    interests: ["markets", "design", "crafts", "entrepreneurship"],
    xp: 2650,
    joined: "2025-12-04",
    skills: ["Branding", "Vendor management"],
  },
  {
    id: "u-hessa",
    name: "Hessa Al Dhaheri",
    handle: "hessa.heritage",
    role: "organiser",
    area: "Madinat Zayed",
    age: 24,
    bio: "Heritage enthusiast documenting Sadu weaving and the women who keep it alive.",
    color: "#8a4125",
    interests: ["heritage", "crafts", "culture"],
    xp: 2980,
    joined: "2025-10-09",
    skills: ["Cultural programming", "Storytelling"],
  },
  {
    id: "u-zayed",
    name: "Zayed Obaid",
    handle: "zayed.lens",
    role: "organiser",
    area: "Liwa",
    age: 20,
    bio: "Landscape photographer. Knows exactly where the light lands on Moreeb at 6:42am.",
    color: "#2f3650",
    interests: ["photography", "outdoors", "nature"],
    xp: 2210,
    joined: "2026-01-21",
    skills: ["Photography", "Guiding"],
  },
  {
    id: "u-noura",
    name: "Noura Hamad",
    handle: "noura.green",
    role: "organiser",
    area: "Ruwais",
    age: 18,
    bio: "Secondary-school sustainability club lead. Beach clean-ups, ghaf seedlings, no single-use cups.",
    color: "#6f8a6a",
    interests: ["sustainability", "youth", "nature"],
    xp: 1890,
    joined: "2026-02-14",
    skills: ["Workshops", "Public speaking"],
  },
  {
    id: "u-fatima",
    name: "Fatima Obaid",
    handle: "nakhla.bakery",
    role: "business",
    area: "Madinat Zayed",
    bio: "Bakes from her home kitchen in Madinat Zayed. Luqaimat recipe inherited from her grandmother.",
    color: "#c9912a",
    interests: ["food", "markets"],
    xp: 860,
    joined: "2026-01-05",
    businessId: "b-nakhla",
  },
  {
    id: "u-aisha",
    name: "Aisha Salem",
    handle: "community.team",
    role: "admin",
    area: "Madinat Zayed",
    bio: "Community moderator. Reviews sightings, events, listings and fundraising proposals.",
    color: "#555d36",
    interests: [],
    xp: 0,
    joined: "2025-09-01",
  },
  // Additional community members for leaderboards
  { id: "u-saeed", name: "Saeed Mubarak", handle: "saeed.m", role: "member", area: "Ghayathi", bio: "", color: "#8a925f", interests: ["sports"], xp: 1530, joined: "2026-02-01" },
  { id: "u-reem", name: "Reem Ali", handle: "reem.a", role: "member", area: "Mirfa", bio: "", color: "#d07c56", interests: ["food"], xp: 1385, joined: "2026-04-11" },
  { id: "u-khalid", name: "Khalid Juma", handle: "khalid.j", role: "member", area: "Liwa", bio: "", color: "#4b5576", interests: ["outdoors"], xp: 1120, joined: "2026-05-23" },
  { id: "u-alia", name: "Alia Nasser", handle: "alia.n", role: "member", area: "Ruwais", bio: "", color: "#9a6b4f", interests: ["crafts"], xp: 990, joined: "2026-06-07" },
  { id: "u-hamad", name: "Hamad Sultan", handle: "hamad.s", role: "member", area: "Sila", bio: "", color: "#6f8a6a", interests: ["photography"], xp: 870, joined: "2026-07-19" },
];

// People who made their own account (shared public profiles), registered by the store as they arrive.
const accountUsers = new Map<string, User>();
export function registerAccountProfiles(list: { id: string; name: string; area: User["area"]; color: string; joined: string }[]) {
  accountUsers.clear();
  for (const p of list) accountUsers.set(p.id, { id: p.id, name: p.name, handle: "", role: "member", area: p.area, bio: "", color: p.color, interests: [], xp: 0, joined: p.joined });
}

export const userById = (id: string) => users.find((u) => u.id === id) ?? accountUsers.get(id);

/** The person who runs a business, if they have an account in the demo. */
export const businessOwnerId = (businessId: string) => users.find((u) => u.businessId === businessId)?.id;

export const demoAccounts: Record<"member" | "organiser" | "business" | "admin", { userId: string; label: string; blurb: string }> = {
  member: { userId: "u-layla", label: "Community member", blurb: "Explore, RSVP, shop local, collect stamps" },
  organiser: { userId: "u-omar", label: "Young organiser", blurb: "Plan events with the AI Co-Pilot" },
  business: { userId: "u-fatima", label: "Local business", blurb: "Run a storefront, answer collaboration requests" },
  admin: { userId: "u-aisha", label: "Moderator", blurb: "Review submissions and keep trust high" },
};
