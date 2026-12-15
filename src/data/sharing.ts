// The four branches of sharing, community contributions and the Roots of Generosity collection.
// Community contributions are separate records from the daily heritage stories (src/data/ghaf.ts):
// heritage leaves fall one per day; community leaves grow on the tree when a contribution is approved.
// Everything seeded here is SAMPLE content written for the prototype and is labelled as such in the app.

import type { Key } from "@/lib/i18n";
import { displayAuthor, type GhafMemory } from "./ghaf";

export type ShareCategory = "knowledge" | "resource" | "experience" | "memory";

export interface Branch {
  id: ShareCategory;
  /** Index of the branch on the tree (0–3); also its compass sector around the trunk. */
  branch: number;
  label: Key;
  desc: Key;
  /** Subtle leaf tint on the tree and accent in the interface. Muted, natural colours. */
  tint: string;
  icon: "book" | "basket" | "hands" | "scroll";
}

export const BRANCHES: Branch[] = [
  { id: "knowledge", branch: 0, label: "cat.knowledge", desc: "cat.knowledge.desc", tint: "#a9b86a", icon: "book" },
  { id: "resource", branch: 1, label: "cat.resource", desc: "cat.resource.desc", tint: "#c9a45a", icon: "basket" },
  { id: "experience", branch: 2, label: "cat.experience", desc: "cat.experience.desc", tint: "#b98a5e", icon: "hands" },
  { id: "memory", branch: 3, label: "cat.memory", desc: "cat.memory.desc", tint: "#9fb3a4", icon: "scroll" },
];
export const branchOf = (c: ShareCategory) => BRANCHES.find((b) => b.id === c)!;

export type ContributionStatus = "Pending" | "Needs review" | "Approved" | "Rejected" | "Archived";
export type Availability = "Available" | "Interest received" | "Completed" | "Archived";
export type Identity = "full" | "first" | "anonymous";
export type ContactMethod = "inapp" | "moderator";
export type FlagKind = "language" | "harassment" | "hate" | "spam" | "personal" | "privacy" | "media" | "copyright" | "history" | "commerce";

export interface MediaRef {
  /** A /public path or a data: URL stored on this device. */
  src: string;
  credit?: string;
  durationSec?: number;
}

export interface Contribution {
  id: string;
  title: string;
  description: string;
  category: ShareCategory;
  /** The language it was written in. Shown as written; never machine-translated. */
  lang: "en" | "ar";
  /** Demo account that submitted it, or null for seeded samples. */
  contributorId: string | null;
  /** Name as given by the contributor (moderators only when identity is anonymous). */
  contributorName: string;
  identity: Identity;
  community?: string;
  photo?: MediaRef;
  audio?: MediaRef;
  consent: { name: boolean; photo: boolean; audio: boolean; location: boolean; permission: boolean };
  contact: ContactMethod;
  availability: Availability;
  status: ContributionStatus;
  flags: FlagKind[];
  submittedAt: string;
  approvedAt?: string;
  /** Stable community leaf id, assigned when approved. */
  leafId?: string;
  /** Suggested for the Roots of Generosity collection, and who it honours. */
  roots?: boolean;
  honours?: string;
  moderatorNote?: string;
  sample: boolean;
}

export interface ModerationRecord {
  id: string;
  contributionId: string;
  reviewer: string;
  decision: ContributionStatus;
  note?: string;
  at: string;
}

export interface InterestRequest {
  id: string;
  contributionId: string;
  userId: string;
  message: string;
  contact: ContactMethod;
  status: "Sent" | "Seen" | "Withdrawn";
  at: string;
}

/** The name the public sees, respecting the contributor's choice and consent. */
export function publicName(c: Pick<Contribution, "identity" | "contributorName" | "consent">): string | null {
  if (c.identity === "anonymous" || !c.consent.name) return null;
  if (c.identity === "first") return c.contributorName.split(" ")[0];
  return c.contributorName;
}

export const leafIdFor = (c: Pick<Contribution, "id" | "category">) => `leaf-${branchOf(c.category).branch}-${c.id}`;

const S = (o: Omit<Contribution, "sample" | "status" | "flags" | "contributorId" | "leafId" | "consent" | "contact"> & Partial<Contribution>): Contribution => {
  const c: Contribution = {
    sample: true,
    status: "Approved",
    flags: [],
    contributorId: null,
    contact: "inapp",
    consent: { name: true, photo: true, audio: true, location: true, permission: true },
    ...o,
  };
  return { ...c, leafId: leafIdFor(c) };
};

export const seedContributions: Contribution[] = [
  S({
    id: "c-falaj",
    title: "Learning falaj irrigation on a working farm",
    description:
      "An experienced farmer near Liwa offers to show how water was shared between palm gardens by turns, and how the channels are kept clear. Small groups on Friday mornings in the cooler months.",
    category: "knowledge",
    lang: "en",
    contributorName: "Saeed",
    identity: "first",
    community: "Liwa",
    photo: { src: "/images/falaj.jpg", credit: "Okhtyartist, CC BY-SA 4.0" },
    availability: "Available",
    submittedAt: "2026-11-28T09:10:00+04:00",
    approvedAt: "2026-11-28T15:00:00+04:00",
  }),
  S({
    id: "c-sadu",
    title: "جدّتي تعلّم أساسيات السدو",
    description:
      "جدّتي مستعدة تعلّم البنات والأولاد أساسيات نسج السدو: تجهيز الصوف، والألوان، والنقشات القديمة وأسماؤها. الجلسات في المجلس بعد العصر، والأدوات علينا.",
    category: "knowledge",
    lang: "ar",
    contributorName: "مريم",
    identity: "first",
    community: "Ghayathi",
    photo: { src: "/images/sadu.jpg", credit: "Ashley Columbus, CC0" },
    availability: "Available",
    roots: true,
    honours: "جدّتي، نسّاجة سدو من غياثي",
    submittedAt: "2026-11-30T16:40:00+04:00",
    approvedAt: "2026-12-01T10:00:00+04:00",
  }),
  S({
    id: "c-tutor",
    title: "Free maths and physics tutoring",
    description:
      "I'm a university student home for the holidays. I can help Grade 9 to 12 students with maths and physics, online or at the public library in Madinat Zayed.",
    category: "knowledge",
    lang: "en",
    contributorName: "Hamdan",
    identity: "first",
    community: "Madinat Zayed",
    availability: "Interest received",
    submittedAt: "2026-12-03T20:15:00+04:00",
    approvedAt: "2026-12-04T09:30:00+04:00",
  }),
  S({
    id: "c-nabati",
    title: "جلسة شعر نبطي للشباب",
    description: "نقرأ قصائد نبطية قديمة ونتعرّف على أوزانها، ونجرّب نكتب أبياتاً بسيطة مع بعض. مناسبة لمن عمره ١٤ سنة وفوق.",
    category: "knowledge",
    lang: "ar",
    contributorName: "خليفة",
    identity: "anonymous",
    community: "Mirfa",
    availability: "Available",
    submittedAt: "2026-12-06T19:00:00+04:00",
    approvedAt: "2026-12-07T11:00:00+04:00",
  }),
  S({
    id: "c-dates",
    title: "Surplus Khalas dates for neighbouring families",
    description:
      "Our palms gave more than we can eat this season. Around 20 kg of Khalas dates, packed in boxes, free for families nearby. Collection from the farm gate in the evening.",
    category: "resource",
    lang: "en",
    contributorName: "Fatima",
    identity: "first",
    community: "Liwa",
    photo: { src: "/images/dates.jpg", credit: "J.P.Lon, CC BY-SA 4.0" },
    availability: "Available",
    submittedAt: "2026-12-02T17:20:00+04:00",
    approvedAt: "2026-12-02T21:00:00+04:00",
  }),
  S({
    id: "c-tools",
    title: "Harvest tools and baskets to lend",
    description:
      "Two hand sickles in good condition, a ladder for palm work and a few woven baskets. Happy to lend them for the harvest; please bring them back afterwards.",
    category: "resource",
    lang: "en",
    contributorName: "Rashid",
    identity: "anonymous",
    community: "Liwa",
    photo: { src: "/images/basket.jpg", credit: "Ramon FVelasquez, CC BY-SA 3.0" },
    availability: "Available",
    submittedAt: "2026-12-05T08:00:00+04:00",
    approvedAt: "2026-12-05T12:30:00+04:00",
  }),
  S({
    id: "c-books",
    title: "كتب ومراجع للمرحلة الثانوية",
    description: "عندي كتب ومراجع للصفين العاشر والحادي عشر بحالة ممتازة. مجاناً لأي طالب يحتاجها.",
    category: "resource",
    lang: "ar",
    contributorName: "نورة",
    identity: "first",
    community: "Ruwais",
    availability: "Completed",
    submittedAt: "2026-11-25T13:00:00+04:00",
    approvedAt: "2026-11-25T18:00:00+04:00",
  }),
  S({
    id: "c-luqaimat",
    title: "Cooking luqaimat with my mother",
    description:
      "My mother is happy to welcome a few young people to learn how she makes luqaimat and date syrup, the way her mother taught her. One afternoon at home; women and girls only.",
    category: "experience",
    lang: "en",
    contributorName: "Aisha",
    identity: "first",
    community: "Madinat Zayed",
    photo: { src: "/images/luqaimat.jpg", credit: "Benreis, CC BY 3.0" },
    availability: "Available",
    submittedAt: "2026-12-04T15:45:00+04:00",
    approvedAt: "2026-12-05T09:00:00+04:00",
  }),
  S({
    id: "c-harvest",
    title: "صباح في المزرعة وقت الصرام",
    description: "تعالوا نقضي صباحاً في المزرعة وقت الصرام: نتعلّم كيف تُقطف العذوق ويُفرز الرطب، ونختم بالقهوة والتمر تحت النخل.",
    category: "experience",
    lang: "ar",
    contributorName: "سالم",
    identity: "first",
    community: "Liwa",
    photo: { src: "/images/palms.jpg", credit: "weirdweasel, CC BY-SA 4.0" },
    availability: "Interest received",
    submittedAt: "2026-12-08T07:30:00+04:00",
    approvedAt: "2026-12-08T12:00:00+04:00",
  }),
  S({
    id: "c-falcon",
    title: "A morning with falcons: care and tradition",
    description:
      "A falconer offers a short talk about how falcons are cared for and trained, and why falconry is part of Emirati heritage. Watching and questions only; no handling of the birds.",
    category: "experience",
    lang: "en",
    contributorName: "Khalifa",
    identity: "first",
    community: "Sila",
    photo: { src: "/images/falcon.jpg", credit: "Tilo Hauke, CC BY-SA 3.0" },
    availability: "Available",
    submittedAt: "2026-12-09T10:00:00+04:00",
    approvedAt: "2026-12-09T16:00:00+04:00",
  }),
  S({
    id: "c-wedding",
    title: "عرس جدّي تحت الغافة",
    description:
      "كان جدّي يحكي أن عرسه كان تحت ظل غافة كبيرة، وأن الأهل جاؤوا من المناطق القريبة، والعشاء طبخته نساء الفريج كلهن مع بعض. ما عندنا صورة، لكن الحكاية نعيدها كل عيد.",
    category: "memory",
    lang: "ar",
    contributorName: "حمد",
    identity: "first",
    community: "Liwa",
    availability: "Available",
    submittedAt: "2026-12-07T21:00:00+04:00",
    approvedAt: "2026-12-08T10:00:00+04:00",
  }),
  S({
    id: "c-saying",
    title: "The neighbour before the house",
    description:
      "My grandmother always repeated 'al-jar qabl al-dar', the neighbour before the house. She meant you choose who you live beside before you choose the walls. Our door was always open to the family next door.",
    category: "memory",
    lang: "en",
    contributorName: "Alia",
    identity: "anonymous",
    community: "Mirfa",
    availability: "Available",
    submittedAt: "2026-12-10T12:00:00+04:00",
    approvedAt: "2026-12-10T18:00:00+04:00",
  }),
  S({
    id: "c-pearling",
    title: "My great-uncle's pearling seasons",
    description:
      "He went out on the boats as a young diver from Delma. He remembered the songs that kept the rhythm of the oars, and how the crew shared every meal from one pot. I wrote down what he told us before he passed.",
    category: "memory",
    lang: "en",
    contributorName: "Mariam",
    identity: "first",
    community: "Delma",
    photo: { src: "/images/dhow.jpg", credit: "A.Davey, CC BY 2.0" },
    availability: "Available",
    roots: true,
    honours: "My great-uncle, a pearl diver from Delma",
    submittedAt: "2026-12-11T19:30:00+04:00",
    approvedAt: "2026-12-12T09:00:00+04:00",
  }),
];

/** A few pending submissions so moderators have something to review (sample content). */
export const seedQueue: Contribution[] = [
  {
    ...S({
      id: "c-q-water",
      title: "Old water well near our farm, built in 1890",
      description:
        "The well behind our farm was the first one in the whole region and was built in 1890 by my great-grandfather. Families from far away came to it. Happy to show it to visitors.",
      category: "memory",
      lang: "en",
      contributorName: "Khalid Juma",
      identity: "full",
      community: "Liwa",
      availability: "Available",
      submittedAt: "2026-12-13T18:00:00+04:00",
    }),
    status: "Needs review",
    approvedAt: undefined,
    leafId: undefined,
    contributorId: "u-khalid",
    flags: ["history"],
  },
  {
    ...S({
      id: "c-q-sell",
      title: "Fresh honey, best price, call 050 123 4567",
      description: "Selling Sidr honey, AED 250 per kilo, limited stock. Call or WhatsApp 050 123 4567 now!!!",
      category: "resource",
      lang: "en",
      contributorName: "Unknown",
      identity: "full",
      availability: "Available",
      submittedAt: "2026-12-14T08:40:00+04:00",
    }),
    status: "Pending",
    approvedAt: undefined,
    leafId: undefined,
    contributorId: "u-hamad",
    flags: ["personal", "commerce", "spam"],
  },
];

/** Approved Ghaf journal memories also grow leaves on the memory branch (one record type each, no duplication). */
export function memoryAsContribution(m: GhafMemory): Contribution {
  return {
    id: m.id,
    title: m.title,
    description: m.body,
    category: "memory",
    lang: /[\u0600-\u06FF]/.test(m.title + m.body) ? "ar" : "en",
    contributorId: m.submittedBy,
    contributorName: displayAuthor(m),
    identity: m.attribution === "Anonymous" ? "anonymous" : "full",
    photo: m.image && m.imagePublic ? { src: m.image } : undefined,
    consent: { name: m.attribution !== "Anonymous", photo: m.imagePublic, audio: false, location: false, permission: m.consent.peopleAgreed },
    contact: "moderator",
    availability: "Available",
    status: "Approved",
    flags: [],
    submittedAt: m.at,
    approvedAt: m.at,
    leafId: `leaf-3-${m.id}`,
    sample: m.fictional,
  };
}

// ─── Roots of Generosity ───────────────────────────────────

export interface RootsStory {
  id: string;
  name: string;
  nameAr: string;
  role: string;
  roleAr: string;
  practice: string;
  practiceAr: string;
  story: string[];
  storyAr: string[];
  passedOn: string;
  passedOnAr: string;
  image: string;
  credit: string;
  /** Always true for seeded stories: illustrative composites, not real people. */
  illustrative: true;
}

export const rootsStories: RootsStory[] = [
  {
    id: "r-weaver",
    name: "Umm Hamad",
    nameAr: "أم حمد",
    role: "Sadu weaver, Ghayathi",
    roleAr: "نسّاجة سدو، غياثي",
    practice: "Al Sadu weaving",
    practiceAr: "نسج السدو",
    story: [
      "She learned to spin goat and camel hair as a girl, sitting beside her mother at the ground loom. The patterns had names, and each name carried a memory: the eye of the camel, the teeth of the comb.",
      "When fewer girls wanted to learn, she started inviting her granddaughters and their friends on Thursday afternoons. She never sold a single piece. 'A bait al-sha'ar is made by many hands,' she would say.",
    ],
    storyAr: [
      "تعلّمت غزل شعر الماعز والإبل وهي صغيرة، جالسة جنب أمها عند النول الأرضي. كان لكل نقشة اسم، ولكل اسم ذكرى: عين الجمل، وأسنان المشط.",
      "ولمّا قلّت البنات اللي يبون يتعلمون، صارت تعزم حفيداتها وربعهن عصر كل خميس. ما باعت قطعة وحدة في حياتها. وكانت تقول: «بيت الشعر يبنونه أيادٍ واجد».",
    ],
    passedOn: "Six granddaughters can now set up a loom and weave the basic patterns.",
    passedOnAr: "ست حفيدات صرن يقدرن يجهّزن النول وينسجن النقشات الأساسية.",
    image: "/images/sadu.jpg",
    credit: "Ashley Columbus, CC0 (shows Sadu weaving, not the person)",
    illustrative: true,
  },
  {
    id: "r-farmer",
    name: "Bu Saeed",
    nameAr: "بو سعيد",
    role: "Date farmer, Liwa",
    roleAr: "مزارع نخيل، ليوا",
    practice: "Palm care and water sharing",
    practiceAr: "رعاية النخيل وتقاسم الماء",
    story: [
      "For forty seasons he climbed his palms to pollinate them by hand, and he could name every variety by the shape of its fronds. In harvest weeks, the first boxes always went to the neighbours and the mosque.",
      "He kept a notebook of when each garden received water. When younger farmers asked, he simply handed it over and walked the channels with them.",
    ],
    storyAr: [
      "أربعين موسماً وهو يطلع نخيله ويلقّحها بيده، ويعرف كل صنف من شكل سعفه. وفي أيام الصرام، أول الصناديق دايماً للجيران وللمسجد.",
      "كان عنده دفتر يكتب فيه متى يوصل الماء لكل بستان. ولمّا سأله المزارعون الشباب، عطاهم الدفتر ومشى معهم على السواقي.",
    ],
    passedOn: "His watering notebook is now used by three neighbouring farms.",
    passedOnAr: "دفتر السقي حقه صار تستخدمه ثلاث مزارع مجاورة.",
    image: "/images/palms.jpg",
    credit: "weirdweasel, CC BY-SA 4.0 (shows a palm oasis, not the person)",
    illustrative: true,
  },
  {
    id: "r-cook",
    name: "Umm Ali",
    nameAr: "أم علي",
    role: "Home cook, Madinat Zayed",
    roleAr: "طبّاخة بيت، مدينة زايد",
    practice: "Luqaimat, harees and date syrup",
    practiceAr: "اللقيمات والهريس والدبس",
    story: [
      "Her kitchen fed every wedding, every mourning and every Ramadan iftar on the street. She measured by hand and by smell, never by cup.",
      "Late in life she agreed to be filmed by her grandson so the recipes would not be lost. She insisted the video start with the neighbours' names, not hers.",
    ],
    storyAr: [
      "مطبخها كان يطعم كل عرس وكل عزاء وكل فطور رمضان في الفريج. كانت تقيس بيدها وبريحة الطبخ، مب بالأكواب.",
      "وفي آخر عمرها رضت إن حفيدها يصوّرها عشان ما تضيع الوصفات. وشرطت إن الفيديو يبدأ بأسماء الجيران، مب باسمها.",
    ],
    passedOn: "Her recipes, written down by her grandchildren for the whole family.",
    passedOnAr: "وصفاتها، كتبها أحفادها للعائلة كلها.",
    image: "/images/luqaimat.jpg",
    credit: "Benreis, CC BY 3.0 (shows luqaimat, not the person)",
    illustrative: true,
  },
  {
    id: "r-fisher",
    name: "Bu Rashid",
    nameAr: "بو راشد",
    role: "Fisherman, Delma",
    roleAr: "صياد، دلما",
    practice: "Reading the sea and making gargoor traps",
    practiceAr: "قراءة البحر وصناعة القراقير",
    story: [
      "He could tell the season's fish from the colour of the water and the direction of the wind. He wove gargoor traps from palm fronds long after wire became common.",
      "Every summer he took the island's boys out at dawn, taught them knots and patience, and made them return the small fish to the sea.",
    ],
    storyAr: [
      "كان يعرف سمك الموسم من لون الماي واتجاه الهوا. وظل يسف القراقير من السعف حتى بعد ما انتشرت قراقير السيم.",
      "كل صيف يطلع بعيال الجزيرة مع الفجر، يعلّمهم العقد والصبر، ويخلّيهم يردّون السمك الصغير للبحر.",
    ],
    passedOn: "A generation of island boys who still return the small fish.",
    passedOnAr: "جيل من عيال الجزيرة ما زالوا يردّون السمك الصغير للبحر.",
    image: "/images/dhow.jpg",
    credit: "A.Davey, CC BY 2.0 (shows a traditional boat, not the person)",
    illustrative: true,
  },
];
