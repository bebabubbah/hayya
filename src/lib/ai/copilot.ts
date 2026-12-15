// The Event Co-Pilot's demo engine: turns a one-line idea into a structured, editable plan, and drafts a
// sponsorship proposal from an event's real details. Rule-based and local (free demo mode): it makes
// suggestions, never facts. It does not invent prices, venues' availability, partners or audience sizes.

import type { Area, BudgetCategory, CollabNeed, EventCategory, EventFormat, SponsorOption, SponsorshipProposal } from "../types";

export interface IdeaPlan {
  title: string;
  category: EventCategory;
  area: Area | null;
  audience: string;
  format: EventFormat;
  summary: string;
  structure: { at: string; title: string }[];
  activities: string[];
  checklist: string[];
  resources: string[];
  budgetCategories: { category: BudgetCategory; note: string }[];
  volunteerRoles: string[];
  collaborationNeeds: CollabNeed[];
  timeline: { when: string; task: string }[];
  risks: string[];
  /** what the co-pilot assumed, so the organiser can check it */
  assumptions: string[];
}

const AREAS: [RegExp, Area][] = [
  [/madinat\s*zayed|madinat\s*zaid/i, "Madinat Zayed"],
  [/liwa|mezaira/i, "Liwa"],
  [/mirfa|marfa/i, "Mirfa"],
  [/ruwais/i, "Ruwais"],
  [/ghayathi|ghiyathi/i, "Ghayathi"],
  [/\bsila\b|silaa/i, "Sila"],
  [/delma|dalma/i, "Delma"],
];

type Theme = { cat: EventCategory; key: string };
const THEMES: [RegExp, Theme][] = [
  [/cook|recipe|cuisine|kitchen|bak(e|ing)|food|dish|chef|harees|luqaimat/i, { cat: "Workshops", key: "cooking" }],
  [/football|futsal|sport|tournament|\brun\b|running|race|padel|basketball|volleyball|fitness/i, { cat: "Sports", key: "sport" }],
  [/clean|litter|recycl|environment|plant(ing)?|trees?|ghaf|sustainab|beach/i, { cat: "Volunteering", key: "environment" }],
  [/star|astronom|telescope|night sky|meteor/i, { cat: "Outdoors", key: "stars" }],
  [/photo|camera|film/i, { cat: "Photography", key: "photo" }],
  [/market|bazaar|souq|stall|makers?/i, { cat: "Markets", key: "market" }],
  [/startup|business|entrepreneur|pitch|selling/i, { cat: "Entrepreneurship", key: "business" }],
  [/code|coding|robot|tech|programming|\bai\b|science|stem/i, { cat: "Workshops", key: "tech" }],
  [/heritage|tradition|culture|sadu|falcon|poetry|nabati|majlis|dance|ayyala/i, { cat: "Culture & heritage", key: "heritage" }],
  [/hike|camp|desert|dune|outdoor|nature/i, { cat: "Outdoors", key: "outdoors" }],
  [/family|kids|children/i, { cat: "Family", key: "family" }],
  [/workshop|class|course|session|lesson/i, { cat: "Workshops", key: "workshop" }],
];

const titleCase = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w, i) => (i > 0 && /^(a|an|and|for|of|the|in|on|at|to|with)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

function findTitle(text: string, fallback: string) {
  const m = text.match(/(?:organi[sz]e|host|run|plan|start|hold|make|do)\s+(?:a|an|the|some)?\s*(.+?)(?:\s+for\s+|\s+in\s+|\s+at\s+|\s+with\s+|[.,!?]|$)/i);
  const t = m?.[1]?.trim();
  if (t && t.length >= 4 && t.length <= 70) return titleCase(t);
  return fallback;
}

function findAudience(text: string) {
  const m = text.match(/\bfor\s+(.+?)(?:\s+in\s+|\s+at\s+|\s+on\s+|[.,!?]|$)/i);
  return m?.[1]?.trim().replace(/^the\s+/i, "") ?? "";
}

export function ideaToPlan(raw: string): IdeaPlan {
  const text = raw.trim().replace(/\s+/g, " ").slice(0, 400);
  const theme = THEMES.find(([re]) => re.test(text))?.[1] ?? { cat: "Workshops" as EventCategory, key: "community" };
  const area = AREAS.find(([re]) => re.test(text))?.[1] ?? null;
  const audienceRaw = findAudience(text);
  const young = /student|youth|young|teen|school|universit|college/i.test(text);
  const minors = /school|teen|kids|children|under 18|grade/i.test(text);
  const online = /online|virtual|zoom|remote/i.test(text);
  const outdoorish = ["environment", "stars", "outdoors", "sport", "photo"].includes(theme.key);
  const food = theme.key === "cooking" || theme.key === "market" || /food|coffee|qahwa|dinner|lunch|breakfast/i.test(text);
  const fallbackTitle: Record<string, string> = {
    cooking: "Community Cooking Workshop",
    sport: "Community Sports Day",
    environment: "Community Clean-up",
    stars: "Stargazing Evening",
    photo: "Photo Walk",
    market: "Makers' Market",
    business: "Young Entrepreneurs Evening",
    tech: "Hands-on Tech Workshop",
    heritage: "Heritage Evening",
    outdoors: "Desert Outing",
    family: "Family Afternoon",
    workshop: "Community Workshop",
    community: "Community Gathering",
  };
  const title = findTitle(text, fallbackTitle[theme.key]);
  const audience = audienceRaw ? audienceRaw.charAt(0).toUpperCase() + audienceRaw.slice(1) : young ? "Young people aged 16–30" : "Residents of all ages";

  const activitiesByTheme: Record<string, string[]> = {
    cooking: ["Short story of the dish and where it comes from", "Live demonstration by an experienced cook", "Hands-on cooking in small groups", "Tasting and sharing what each group made", "Recipe cards to take home"],
    sport: ["Registration and team draw", "Warm-up led by a coach or volunteer", "Group matches", "Finals", "Prize-giving and group photo"],
    environment: ["Safety briefing and kit hand-out", "Clean-up or planting in marked zones", "Sorting what was collected", "Short talk on why it matters locally", "Group photo and thanks"],
    stars: ["Welcome and how to use a telescope", "Naked-eye tour of the sky", "Telescope viewing in small groups", "Stories about the stars' Arabic names", "Warm drinks and questions"],
    photo: ["Meet-up and short briefing", "Guided walk with photo prompts", "Second location", "Sharing favourite shots", "Tips from an experienced photographer"],
    market: ["Stall set-up", "Market opens", "Maker stories on a small stage", "Live music or performance", "Thank-you to makers"],
    business: ["Welcome and why it matters", "Short talks from local founders", "Group challenge", "Pitches", "Feedback and networking"],
    tech: ["Introductions and set-up", "Guided build, step by step", "Free build in pairs", "Show-and-tell", "Next steps and resources"],
    heritage: ["Welcome with qahwa and dates", "Talk or demonstration by a tradition bearer", "Hands-on activity", "Performance or storytelling", "Closing majlis"],
    outdoors: ["Meeting point and safety briefing", "Guided outing", "Rest stop with water and shade", "Activity", "Return and debrief"],
    family: ["Welcome and name badges", "Activity stations for different ages", "Snack break", "Group activity", "Thank-you and goodbye"],
    workshop: ["Welcome and introductions", "Session 1", "Break", "Session 2", "Show-and-tell and feedback"],
    community: ["Welcome", "Main activity", "Community time", "Ideas for next time", "Thanks and close"],
  };
  const activities = activitiesByTheme[theme.key];
  const structure = activities.slice(0, 5).map((t, i) => ({ at: `+${i * 30} min`, title: t }));

  const resources = [
    online ? "Video-call link and a backup link" : "A venue that suits the group size, with toilets and parking",
    ...(food ? ["Ingredients or refreshments", "Food-safe surfaces, gloves and hand-washing"] : []),
    ...(theme.key === "cooking" ? ["Cooking stations or burners", "Utensils and aprons"] : []),
    ...(theme.key === "stars" ? ["Telescopes", "Red torches for walkways"] : []),
    ...(theme.key === "sport" ? ["Pitch or court booking", "Balls, bibs and a first-aid kit"] : []),
    ...(theme.key === "environment" ? ["Gloves, bags and litter pickers", "Water for volunteers"] : []),
    ...(theme.key === "tech" ? ["Laptops or kits", "Power strips and Wi-Fi"] : []),
    ...(outdoorish && !online ? ["Shade and drinking water"] : []),
    "Signage and a sign-in sheet",
    "A first-aid kit and someone trained to use it",
  ];

  const budgetCategories: IdeaPlan["budgetCategories"] = [
    { category: "Venue", note: online ? "Usually none for an online event" : "Ask whether a community or school venue can be used free" },
    ...(food ? [{ category: "Food and refreshments" as BudgetCategory, note: "Ingredients or refreshments per participant" }] : []),
    { category: "Materials", note: "Anything participants use or take home" },
    { category: "Equipment", note: "Hire or borrow; local businesses may lend it" },
    { category: "Marketing and printing", note: "Posters, name badges, recipe or info cards" },
    { category: "Accessibility", note: "Seating, step-free access, translation if needed" },
    { category: "Other", note: "Keep a small contingency for surprises" },
  ];

  const volunteerRoles = [
    "Welcome and sign-in",
    ...(food ? ["Food safety and hygiene lead"] : []),
    ...(theme.key === "sport" ? ["Referees and scorekeepers"] : []),
    "Activity helpers (one per small group)",
    "Photographer, with consent for any photos",
    "Set-up and clean-up crew",
  ];

  const collaborationNeeds: CollabNeed[] = [
    "Volunteers",
    ...(food || theme.key === "market" ? (["Vendors"] as CollabNeed[]) : []),
    "Sponsors",
    ...(["cooking", "tech", "heritage", "workshop", "business"].includes(theme.key) ? (["Workshop hosts"] as CollabNeed[]) : []),
    ...(theme.key === "business" ? (["Speakers"] as CollabNeed[]) : []),
    ...(["stars", "sport", "tech"].includes(theme.key) ? (["Equipment"] as CollabNeed[]) : []),
    ...(young ? (["Community partners"] as CollabNeed[]) : []),
  ];

  const risks = [
    ...(food ? ["Food allergies: ask participants in advance and label ingredients", "Food safety: anyone preparing food should follow food-handling rules"] : []),
    ...(minors ? ["Under-18s need a parent or guardian's consent"] : []),
    ...(outdoorish && !online ? ["Weather: have a backup date or an indoor option", "Heat and sun: shade and water every 30 minutes"] : []),
    "Numbers: cap registrations at what the venue and helpers can manage",
    "Permissions: confirm with the venue and any relevant authority before promoting",
    "Photos: get consent before posting pictures of participants",
  ];

  const assumptions = [
    area ? `Location: ${area}` : "No town mentioned: choose one in the next step",
    `Type of event: ${theme.cat}`,
    audienceRaw ? `Audience: ${audience}` : `Audience not stated; suggested: ${audience}`,
    "No prices or quotes are included: add your own estimates in the budget planner",
  ];

  return {
    title,
    category: theme.cat,
    area,
    audience,
    format: online ? "Online" : "In person",
    summary: `${title}${area ? ` in ${area}` : ""} for ${audience.charAt(0).toLowerCase() + audience.slice(1)}.`,
    structure,
    activities,
    checklist: [
      "Agree the date, time and venue",
      "Write a short description and choose a cover photo",
      "List what you need and what it might cost",
      "Find helpers and give each one a clear role",
      "Ask local businesses or partners for support",
      "Publish the event and share it",
      "Send a reminder two days before",
      "Prepare a sign-in sheet and a feedback question",
    ],
    resources,
    budgetCategories,
    volunteerRoles,
    collaborationNeeds: [...new Set(collaborationNeeds)],
    timeline: [
      { when: "4–6 weeks before", task: "Confirm venue and date; build the budget" },
      { when: "4 weeks before", task: "Send support requests and proposals" },
      { when: "3 weeks before", task: "Publish the event; open registration" },
      { when: "2 weeks before", task: "Confirm helpers, equipment and supplies" },
      { when: "1 week before", task: "Walk through the plan; post an announcement" },
      { when: "On the day", task: "Set up early; sign people in; take attendance" },
      { when: "After", task: "Thank supporters; ask for feedback; record what happened" },
    ],
    risks,
    assumptions,
  };
}

function purposeFrom(i: { title: string; summary: string; description?: string }) {
  const d = (i.description ?? "").trim();
  if (d && d !== i.summary.trim()) return d.length > 400 ? `${d.slice(0, 400).replace(/\s+\S*$/, "")}…` : d;
  return `${i.title} brings people together in Al Dhafra. Write here why it matters and what difference it makes.`;
}

/** A first draft of a sponsorship proposal from the event's own details. Everything stays editable. */
export function draftProposal(i: {
  title: string;
  summary: string;
  /** The event's longer description; the purpose is drafted from it so it doesn't repeat the summary. */
  description?: string;
  audience: string;
  capacity: number;
  organiserName: string;
  gap: number;
  requests: { what: string; preference: "Cash" | "In-kind" | "Either"; value: number }[];
}): Omit<SponsorshipProposal, "updatedAt" | "contact" | "includeBudget"> {
  const inKind = i.requests.filter((r) => r.preference !== "Cash");
  const options: SponsorOption[] = [];
  if (i.gap > 0)
    options.push({
      tier: "Main event supporter",
      ask: `A contribution towards the remaining costs of ${i.title}.`,
      value: Math.round(i.gap / 2 / 50) * 50 || i.gap,
      inKind: false,
      acknowledgement: "Thanked by name at the event and listed as main supporter on the Hayya event page.",
    });
  if (inKind.length)
    options.push({
      tier: "In-kind supporter",
      ask: `Provide ${inKind
        .slice(0, 3)
        .map((r) => r.what.toLowerCase())
        .join(", ")}.`,
      value: inKind.reduce((s, r) => s + r.value, 0),
      inKind: true,
      acknowledgement: "Listed as an in-kind supporter on the event page and thanked at the event.",
    });
  options.push({ tier: "Community supporter", ask: "A smaller contribution of any kind that helps the event happen.", value: 0, inKind: false, acknowledgement: "Thanked on the event page." });
  return {
    purpose: purposeFrom(i),
    audience: i.audience,
    expectedAttendance: i.capacity,
    organiserNote: `${i.organiserName} is organising this event as part of the Hayya community.`,
    requested: i.gap > 0 ? `We are looking for support to cover a remaining gap of about AED ${i.gap.toLocaleString("en-US")}, in cash or in kind.` : "We are looking for in-kind support and partners.",
    options,
  };
}
