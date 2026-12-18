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
  [/madinat\s*zayed|madinat\s*zaid|مدينة زايد/i, "Madinat Zayed"],
  [/liwa|mezaira|ليوا|مزيرعة/i, "Liwa"],
  [/mirfa|marfa|المرفأ|مرفأ/i, "Mirfa"],
  [/ruwais|الرويس|رويس/i, "Ruwais"],
  [/ghayathi|ghiyathi|غياثي/i, "Ghayathi"],
  [/\bsila\b|silaa|السلع/i, "Sila"],
  [/delma|dalma|دلما/i, "Delma"],
  [/sir\s*bani\s*yas|صير بني ياس/i, "Sir Bani Yas"],
  [/jebel\s*dhanna|jabal\s*dhanna|جبل الظنة/i, "Jebel Dhanna"],
];

// Each theme lists the words that point to it, in English and Arabic. Every theme is scored by how many of
// its words appear, and the best score wins (ties go to the earlier theme). An earlier version took the first
// theme with any match, so "yoga on the beach" became a beach clean-up and "food trucks" a cooking class.
type Theme = { cat: EventCategory; key: string; words: RegExp[] };
const THEMES: Theme[] = [
  { cat: "Markets", key: "market", words: [/market|bazaar|souq|stall|makers?\b|food\s*trucks?|pop-?up/i, /سوق|بازار|بسطة|عربات الطعام/] },
  { cat: "Workshops", key: "cooking", words: [/cook|recipe|cuisine|kitchen|bak(e|ing)|chef|harees|luqaimat/i, /\bfood\b|\bdish/i, /طبخ|طبيخ|وصفة|مطبخ|خبز|هريس|لقيمات|أكل|طعام/] },
  { cat: "Sports", key: "wellness", words: [/yoga|meditat|pilates|stretch|wellbeing|wellness|mindful|breath/i, /walk(ing)? club|health walk/i, /يوغا|تأمل|صحة|لياقة هادئة/] },
  { cat: "Sports", key: "sport", words: [/football|futsal|soccer|cricket|padel|basketball|volleyball|tennis|tournament|match/i, /sport|\brun\b|running|race|marathon|fitness|cycling|bike/i, /كرة|رياضة|بطولة|مباراة|جري|سباق|دراجات/] },
  { cat: "Volunteering", key: "environment", words: [/clean-?\s?up|litter|rubbish|recycl|plastic/i, /environment|sustainab|planting|plant trees|ghaf|mangrove/i, /تنظيف|نفايات|تدوير|بيئة|زراعة|أشجار|غاف|قرم/] },
  { cat: "Outdoors", key: "stars", words: [/star|astronom|telescope|night sky|meteor|planet|moon/i, /نجوم|فلك|تلسكوب|سماء الليل|القمر/] },
  { cat: "Photography", key: "photo", words: [/photo|camera|film/i, /تصوير|كاميرا|صور/] },
  { cat: "Culture & heritage", key: "arts", words: [/\bart\b|arts\b|artist|exhibition|gallery|paint|drawing|sketch|mural|calligraph/i, /music|concert|band|sing|oud|theatre|theater|craft|pottery/i, /فن|رسم|معرض|لوحة|خط عربي|موسيقى|حفل|عود|مسرح|حرف/] },
  { cat: "Educational", key: "talk", words: [/talk|lecture|book club|reading|library|story ?time|debate|panel/i, /محاضرة|ندوة|كتاب|قراءة|مكتبة|حكاية|نقاش/] },
  { cat: "Entrepreneurship", key: "business", words: [/startup|business|entrepreneur|pitch|selling|founder/i, /ريادة|مشروع|شركة ناشئة|أعمال/] },
  { cat: "Workshops", key: "tech", words: [/\bcod(e|ing)\b|robot|tech|programming|\bai\b|science|stem|3d print/i, /برمجة|روبوت|تقنية|علوم|ذكاء اصطناعي/] },
  { cat: "Culture & heritage", key: "heritage", words: [/heritage|tradition|culture|sadu|falcon|camel|majlis|ayyala|dance/i, /poetry|nabati|qahwa|gahwa|dates/i, /تراث|تقاليد|ثقافة|سدو|صقور|هجن|مجلس|عيالة|شعر|نبطي|قهوة/] },
  { cat: "Outdoors", key: "outdoors", words: [/hike|hiking|camp|desert|dune|outdoor|nature|beach|safari/i, /رحلة|تخييم|صحراء|كثبان|طبيعة|شاطئ|البر/] },
  { cat: "Family", key: "family", words: [/family|families|kids|children|parents/i, /عائلة|عائلات|أسر|أطفال|أولياء/] },
  { cat: "Workshops", key: "workshop", words: [/workshop|class|course|session|lesson|training/i, /ورشة|دورة|درس|تدريب/] },
];

function pickTheme(text: string): Theme {
  let best: Theme | null = null;
  let bestScore = 0;
  for (const t of THEMES) {
    const score = t.words.filter((re) => re.test(text)).length;
    if (score > bestScore) {
      best = t;
      bestScore = score;
    }
  }
  return best ?? { cat: "Community", key: "community", words: [] };
}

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
  // No verb: use the start of the idea itself, up to "for", "in", "with"…, if it reads like a name.
  if (/^[\x20-\x7E]+$/.test(text) && !/^(i|we|my|our)\b/i.test(text)) {
    const head = text.replace(/^(a|an|the|some)\s+/i, "").split(/\s+(?:for|in|at|with|by|every|this|next)\s+|[.,!?]/i)[0].trim();
    if (head.length >= 4 && head.length <= 50 && head.split(" ").length <= 6) return titleCase(head);
  }
  return fallback;
}

function findAudience(text: string) {
  const m = text.match(/\bfor\s+(.+?)(?:\s+in\s+|\s+at\s+|\s+on\s+|[.,!?]|$)/i);
  return m?.[1]?.trim().replace(/^the\s+/i, "") ?? "";
}

export function ideaToPlan(raw: string): IdeaPlan {
  const text = raw.trim().replace(/\s+/g, " ").slice(0, 400);
  const theme = pickTheme(text);
  const area = AREAS.find(([re]) => re.test(text))?.[1] ?? null;
  const audienceRaw = findAudience(text);
  const young = /student|youth|young|teen|school|universit|college|طلاب|طالبات|شباب|مدرسة|جامعة|مراهق/i.test(text);
  const minors = /school|teen|kids|children|under 18|grade|مدرسة|مراهق|أطفال/i.test(text);
  const online = /online|virtual|zoom|remote|عن بعد|أونلاين/i.test(text);
  const outdoorish = ["environment", "stars", "outdoors", "sport", "photo", "wellness"].includes(theme.key) || /beach|outdoor|park|شاطئ|حديقة/i.test(text);
  const food = theme.key === "cooking" || theme.key === "market" || /food|coffee|qahwa|gahwa|dinner|lunch|breakfast|أكل|طعام|قهوة|عشاء|غداء|فطور/i.test(text);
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
    arts: "Community Arts Evening",
    wellness: "Morning Wellness Session",
    talk: "Community Talk",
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
    arts: ["Welcome and a look at the work on show", "Artist talk or demonstration", "Hands-on session for visitors", "Live music or performance", "Feedback wall and thanks"],
    wellness: ["Welcome and a quick health check", "Gentle warm-up", "Main session led by a qualified instructor", "Cool-down and water", "Tea and time to talk"],
    talk: ["Welcome and introductions", "Talk by the speaker", "Questions from the room", "Small-group discussion", "Thanks and what's next"],
    community: ["Welcome with qahwa and dates", "Introductions around the room", "The main activity, led by the organiser", "Ideas for the next gathering", "Thanks and close"],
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
    ...(theme.key === "arts" ? ["Display boards or easels", "Art materials for the hands-on session"] : []),
    ...(theme.key === "wellness" ? ["Mats", "A qualified instructor"] : []),
    ...(theme.key === "talk" ? ["Chairs, a microphone and a screen"] : []),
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
    ...(["cooking", "tech", "heritage", "workshop", "business", "arts", "wellness"].includes(theme.key) ? (["Workshop hosts"] as CollabNeed[]) : []),
    ...(["business", "talk"].includes(theme.key) ? (["Speakers"] as CollabNeed[]) : []),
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

function purposeFrom(i: { title: string; summary: string; description?: string; area?: string | null }) {
  const d = (i.description ?? "").trim();
  if (d && d !== i.summary.trim()) return d.length > 400 ? `${d.slice(0, 400).replace(/\s+\S*$/, "")}…` : d;
  return `${i.title} brings people together in ${i.area || "your community"}. Write here why it matters and what difference it makes.`;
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
