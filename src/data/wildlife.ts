// Native wildlife of the UAE used for the daily Ghaf visitor and the personal companion.
// Images are real photographs (Wikimedia Commons, CC licences — see /credits) with the background
// removed on-device. Conservation statuses are IUCN global assessments; none of these species is
// claimed to be found only in the UAE.

export type AnimalId = "oryx" | "gazelle" | "fox" | "hare" | "sandcat" | "dhub" | "hedgehog" | "saker" | "hoopoe";

export interface Animal {
  id: AnimalId;
  name: string;
  nameAr: string;
  scientific: string;
  image: string;
  /** Which way the animal faces in the photo. */
  facing: "left" | "right" | "front";
  /** Height of the animal in the Ghaf scene, as % of the scene height (natural relative scale). */
  sceneHeight: number;
  /** Width/height ratio of the cut-out image (for layout without shift). */
  ratio: number;
  personality: string;
  fact: string;
  habitat: string;
  diet: string;
  status: string;
  /** Its role in the UAE's ecosystems and culture. */
  uaeLink: string;
  photoNote?: string;
  idle: "breathe" | "bob";
}

export const animals: Animal[] = [
  {
    id: "oryx",
    name: "Arabian oryx",
    nameAr: "المها العربي",
    scientific: "Oryx leucoryx",
    image: "/wildlife/oryx.png",
    facing: "left",
    sceneHeight: 24,
    ratio: 706 / 609,
    personality: "Calm and patient. Walks long distances without complaint and always finds shade.",
    fact: "It was extinct in the wild by 1972 and became the first animal to return from 'Extinct in the Wild' to 'Vulnerable' (2011).",
    habitat: "Gravel plains and sand desert, in protected reserves",
    diet: "Grasses and shrubs; gets much of its water from plants and dew",
    status: "Vulnerable (IUCN)",
    uaeLink: "Bred in captivity and reintroduced in Abu Dhabi's protected areas, including Sir Bani Yas Island.",
    idle: "breathe",
  },
  {
    id: "gazelle",
    name: "Arabian sand gazelle",
    nameAr: "الريم",
    scientific: "Gazella marica",
    image: "/wildlife/gazelle.png",
    facing: "left",
    sceneHeight: 19,
    ratio: 861 / 817,
    personality: "Alert and quick. Notices everything first and loves an early start.",
    fact: "Pale colouring helps it stay cool and blend into the sand.",
    habitat: "Open sand desert and gravel plains",
    diet: "Grasses, herbs and shrubs",
    status: "Vulnerable (IUCN)",
    uaeLink: "A grazer of the open desert, protected in reserves across Abu Dhabi.",
    idle: "breathe",
  },
  {
    id: "fox",
    name: "Arabian red fox",
    nameAr: "الثعلب الأحمر العربي",
    scientific: "Vulpes vulpes arabica",
    image: "/wildlife/fox.png",
    facing: "front",
    sceneHeight: 12,
    ratio: 498 / 448,
    personality: "Curious and clever. Comes out in the cool of the evening to explore.",
    fact: "Large ears help it hear prey and lose heat.",
    habitat: "Deserts, farms and the edges of towns",
    diet: "Omnivore: rodents, insects, birds, fruit such as dates",
    status: "Least Concern (red fox species, IUCN)",
    uaeLink: "Helps control rodents and insects around farms and oases.",
    idle: "breathe",
  },
  {
    id: "hare",
    name: "Arabian hare",
    nameAr: "الأرنب البري",
    scientific: "Lepus capensis (Arabian population)",
    image: "/wildlife/hare.png",
    facing: "left",
    sceneHeight: 11,
    ratio: 840 / 836,
    personality: "Gentle and watchful. Rests quietly by day and is quick when it needs to be.",
    fact: "Its long ears work like radiators, releasing body heat.",
    habitat: "Sandy and gravel desert with scattered shrubs",
    diet: "Herbivore: grasses, leaves and shoots",
    status: "Least Concern (IUCN, Cape hare)",
    uaeLink: "An important prey species for desert predators, linking plants to the food web.",
    idle: "breathe",
  },
  {
    id: "sandcat",
    name: "Sand cat",
    nameAr: "القط الرملي",
    scientific: "Felis margarita",
    image: "/wildlife/sandcat.png",
    facing: "left",
    sceneHeight: 10,
    ratio: 900 / 752,
    personality: "Quiet and independent. Brave for its size and happiest at night.",
    fact: "Furry pads under its paws protect it from hot sand and help it walk on dunes.",
    habitat: "Sand dunes and sandy plains",
    diet: "Rodents, reptiles, birds and insects; gets most water from its prey",
    status: "Least Concern (IUCN)",
    uaeLink: "A rarely seen night hunter of Abu Dhabi's sand desert.",
    idle: "breathe",
  },
  {
    id: "dhub",
    name: "Spiny-tailed lizard (dhub)",
    nameAr: "الضب",
    scientific: "Uromastyx aegyptia",
    image: "/wildlife/dhub.png",
    facing: "left",
    sceneHeight: 8,
    ratio: 900 / 502,
    personality: "Steady and sun-loving. Likes a warm rock and a good burrow.",
    fact: "Changes colour as it warms up, becoming paler in the heat.",
    habitat: "Gravel plains and hard sand, living in deep burrows",
    diet: "Mostly plants: leaves, flowers and seeds",
    status: "Vulnerable (IUCN)",
    uaeLink: "Its burrows give shelter to other small desert animals.",
    photoNote: "Photographed in Kuwait.",
    idle: "breathe",
  },
  {
    id: "hedgehog",
    name: "Desert hedgehog",
    nameAr: "القنفذ الصحراوي",
    scientific: "Paraechinus aethiopicus",
    image: "/wildlife/hedgehog.png",
    facing: "right",
    sceneHeight: 7,
    ratio: 900 / 636,
    personality: "Shy but determined. Busy all night and curls up when in doubt.",
    fact: "Can eat scorpions and is resistant to some venoms.",
    habitat: "Dry scrub, farms and desert edges",
    diet: "Insectivore: insects, scorpions, small animals and eggs",
    status: "Least Concern (IUCN)",
    uaeLink: "A natural pest controller around farms and gardens.",
    idle: "breathe",
  },
  {
    id: "saker",
    name: "Saker falcon",
    nameAr: "صقر الحر",
    scientific: "Falco cherrug",
    image: "/wildlife/saker.png",
    facing: "front",
    sceneHeight: 13,
    ratio: 575 / 768,
    personality: "Focused and loyal. Sees far and keeps a cool head.",
    fact: "Wild sakers reach the UAE as winter migrants; the species is central to Arabian falconry.",
    habitat: "Open desert and plains (wild birds in winter)",
    diet: "Birds and small mammals",
    status: "Endangered (IUCN)",
    uaeLink: "At the heart of falconry, UNESCO-listed heritage the UAE shares with other countries.",
    photoNote: "This photo shows a trained bird (with jesses).",
    idle: "bob",
  },
  {
    id: "hoopoe",
    name: "Hoopoe",
    nameAr: "الهدهد",
    scientific: "Upupa epops",
    image: "/wildlife/hoopoe.png",
    facing: "left",
    sceneHeight: 8,
    ratio: 806 / 526,
    personality: "Cheerful and a little dramatic. Raises its crest when excited.",
    fact: "Probes the ground with its long curved bill to find insects and larvae.",
    habitat: "Farms, parks and open ground with trees",
    diet: "Insects and their larvae",
    status: "Least Concern (IUCN)",
    uaeLink: "Seen in gardens and farms, especially during migration.",
    photoNote: "Photographed in Sri Lanka (a different subspecies).",
    idle: "bob",
  },
];

export const animalById = (id: string | undefined) => animals.find((a) => a.id === id);

// ─── Companion customisation ────────────────────────────
// Restrained and culturally grounded: a backdrop, a frame and one small charm. No clothing on animals.

export type ItemSlot = "backdrop" | "frame" | "charm";

export interface GhafProgress {
  read: number;
  readToday: boolean;
  met: number;
  submitted: number;
  readCategories: string[];
}

export interface CompanionItem {
  id: string;
  slot: ItemSlot;
  name: string;
  nameAr: string;
  description: string;
  /** Plain-language unlock rule. */
  unlock: string;
  isUnlocked: (p: GhafProgress) => boolean;
  /** Progress towards unlocking, [have, need]. */
  progress: (p: GhafProgress) => [number, number];
  image?: string;
}

const always = () => true;
const done = (): [number, number] => [1, 1];

export const companionItems: CompanionItem[] = [
  { id: "bg-dunes", slot: "backdrop", name: "Dunes at dawn", nameAr: "كثبان الفجر", description: "Soft light on the Rub' al Khali.", unlock: "Available from the start", isUnlocked: always, progress: done, image: "/images/dunes.jpg" },
  { id: "bg-ghaf", slot: "backdrop", name: "Ghaf shade", nameAr: "ظل الغافة", description: "Resting under the national tree.", unlock: "Read 3 Ghaf stories", isUnlocked: (p) => p.read >= 3, progress: (p) => [Math.min(p.read, 3), 3], image: "/images/ghaf.jpg" },
  { id: "bg-night", slot: "backdrop", name: "Liwa night sky", nameAr: "سماء ليوا", description: "Stars over the desert.", unlock: "Meet 3 different visitors at the tree", isUnlocked: (p) => p.met >= 3, progress: (p) => [Math.min(p.met, 3), 3], image: "/images/milkyway.jpg" },
  { id: "bg-mangrove", slot: "backdrop", name: "Mangrove coast", nameAr: "ساحل القرم", description: "Where the desert meets the sea.", unlock: "Share a memory with the tree", isUnlocked: (p) => p.submitted >= 1, progress: (p) => [Math.min(p.submitted, 1), 1], image: "/images/mangroves.jpg" },
  { id: "fr-plain", slot: "frame", name: "Plain", nameAr: "بسيط", description: "A simple sand-coloured edge.", unlock: "Available from the start", isUnlocked: always, progress: done },
  { id: "fr-sadu", slot: "frame", name: "Sadu band", nameAr: "شريط السدو", description: "Red, black and white geometric weaving.", unlock: "Read 5 Ghaf stories", isUnlocked: (p) => p.read >= 5, progress: (p) => [Math.min(p.read, 5), 5] },
  { id: "fr-talli", slot: "frame", name: "Talli thread", nameAr: "خيط التلي", description: "A fine braid of silver and gold thread.", unlock: "Read stories from 4 different categories", isUnlocked: (p) => p.readCategories.length >= 4, progress: (p) => [Math.min(p.readCategories.length, 4), 4] },
  { id: "ch-none", slot: "charm", name: "No charm", nameAr: "بدون", description: "Keep it simple.", unlock: "Available from the start", isUnlocked: always, progress: done },
  { id: "ch-leaf", slot: "charm", name: "Ghaf leaf", nameAr: "ورقة غاف", description: "A small leaf from the tree.", unlock: "Open today's falling leaf", isUnlocked: (p) => p.readToday || p.read >= 1, progress: (p) => [Math.min(p.read, 1), 1] },
  { id: "ch-dallah", slot: "charm", name: "Dallah", nameAr: "دلة", description: "The coffee pot of welcome.", unlock: "Read a Traditional Food story", isUnlocked: (p) => p.readCategories.includes("Traditional Food"), progress: (p) => [p.readCategories.includes("Traditional Food") ? 1 : 0, 1] },
  { id: "ch-pearl", slot: "charm", name: "Pearl", nameAr: "لؤلؤة", description: "From the old pearling seasons.", unlock: "Read a Sea and Fishing story", isUnlocked: (p) => p.readCategories.includes("Sea and Fishing"), progress: (p) => [p.readCategories.includes("Sea and Fishing") ? 1 : 0, 1] },
];

export const itemById = (id: string | undefined) => companionItems.find((i) => i.id === id);

export interface Companion {
  animalId: AnimalId;
  backdrop: string;
  frame: string;
  charm: string;
  chosenAt: string;
}

export const defaultCompanion = (animalId: AnimalId, at: string): Companion => ({ animalId, backdrop: "bg-dunes", frame: "fr-plain", charm: "ch-none", chosenAt: at });

/** Bond levels grow with Ghaf activity: stories read + species met + memories shared. */
export const bondLevels = [
  { name: "New friends", min: 0 },
  { name: "Trusted", min: 5 },
  { name: "Close companions", min: 12 },
  { name: "Inseparable", min: 25 },
] as const;

export function bondFor(points: number) {
  let idx = 0;
  bondLevels.forEach((l, i) => {
    if (points >= l.min) idx = i;
  });
  const next = bondLevels[idx + 1];
  const cur = bondLevels[idx];
  return { index: idx, current: cur, next, progress: next ? (points - cur.min) / (next.min - cur.min) : 1 };
}
