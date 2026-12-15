// The six chapters of the journey (/journey): five UAE landscapes, then the towns of Al Dhafra.
// An educational simulation: landscapes are generated in code, not live views or monitoring.
// Facts are kept to well-documented, general statements; each points to a source to check.

export type ChapterId = "desert" | "ghaf" | "wadi" | "coast" | "night" | "towns";

export interface Feature {
  id: string;
  name: string;
  nameAr: string;
  body: string;
  facts: string[];
  source: string;
  /** Towns chapter only: where the town sits (approximate centre, WGS84). */
  at?: { lat: number; lon: number };
}

export interface Chapter {
  id: ChapterId;
  num: string;
  title: string;
  titleAr: string;
  kicker: string;
  line: string;
  /** Where in the UAE this landscape is found. */
  where: string;
  features: Feature[];
}

export const chapters: Chapter[] = [
  {
    id: "desert",
    num: "01",
    title: "The Sands",
    titleAr: "الرمال",
    kicker: "Al Dhafra · edge of the Rub' al Khali",
    line: "Wind builds the dunes grain by grain, and rebuilds them every season.",
    where: "Al Dhafra region, Abu Dhabi: around Liwa, at the northern edge of the Rub' al Khali (Empty Quarter).",
    features: [
      {
        id: "dunes",
        name: "Megadunes of Liwa",
        nameAr: "كثبان ليوا",
        body: "South of Liwa the sand rises into some of the tallest dunes on Earth. Tal Moreeb, near Liwa, is often quoted at around 300 metres high.",
        facts: ["The Rub' al Khali is one of the largest continuous sand deserts in the world.", "Prevailing winds shape crescent and linear dunes that slowly migrate."],
        source: "Abu Dhabi Department of Culture and Tourism (Liwa, Tal Moreeb); general geography references",
      },
      {
        id: "plants",
        name: "Plants that hold the sand",
        nameAr: "نباتات تثبّت الرمل",
        body: "Low shrubs such as rimth (Haloxylon salicornicum) and arta (Calligonum) anchor sand with their roots and give shade, food and shelter to desert life.",
        facts: ["Many desert shrubs have small or no leaves to lose less water.", "Their roots spread wide to catch rare rain and dew."],
        source: "Environment Agency – Abu Dhabi (EAD), native plant guides",
      },
    ],
  },
  {
    id: "ghaf",
    num: "02",
    title: "The Ghaf Woodland",
    titleAr: "غابة الغاف",
    kicker: "Prosopis cineraria · the UAE's national tree",
    line: "Where the ghaf grows, there is shade, and where there is shade, there is life.",
    where: "Sandy plains across the UAE, notably inland around Al Ain and in the northern emirates; scattered trees in Al Dhafra.",
    features: [
      {
        id: "ghaf-tree",
        name: "The ghaf",
        nameAr: "شجرة الغاف",
        body: "The ghaf was declared the UAE's national tree in 2008. Its roots reach deep groundwater, so it stays green through summers when almost nothing else does.",
        facts: ["Its roots can reach tens of metres down to groundwater.", "It is a legume: bacteria in its roots fix nitrogen, enriching poor sandy soil.", "Its leaves and pods have long been used as fodder for livestock."],
        source: "UAE Government portal (national symbols); Year of Tolerance 2019 ghaf emblem",
      },
      {
        id: "woodland",
        name: "A woodland, not a tree",
        nameAr: "غابة لا شجرة",
        body: "Groups of ghaf create cooler, more humid pockets of desert. Birds nest in them, insects feed on their flowers and other plants germinate in their shade.",
        facts: ["Ghaf woodlands are protected in several emirates.", "Cutting a ghaf tree without permission is prohibited under UAE environmental rules."],
        source: "Environment Agency – Abu Dhabi (EAD); Ministry of Climate Change and Environment",
      },
    ],
  },
  {
    id: "wadi",
    num: "03",
    title: "Mountains & Wadis",
    titleAr: "الجبال والوديان",
    kicker: "The Hajar Mountains · east of Al Dhafra",
    line: "Rock that was once the floor of an ocean, carved by water that comes only a few times a year.",
    where: "The Hajar Mountains along the UAE's east, from Al Ain to Ras Al Khaimah and Fujairah. Not in Al Dhafra itself.",
    features: [
      {
        id: "ophiolite",
        name: "An ocean floor on land",
        nameAr: "قاع محيط على اليابسة",
        body: "Much of the Hajar range is ophiolite: a slab of ancient oceanic crust pushed up onto the continent. Geologists come from around the world to study it.",
        facts: ["The Semail ophiolite of Oman and the UAE is one of the largest and best-exposed in the world.", "Its dark, iron-rich rocks give the mountains their brown and green tones."],
        source: "Geological surveys of the Oman–UAE ophiolite; general geology references",
      },
      {
        id: "wadi-pool",
        name: "Wadi pools",
        nameAr: "برك الوادي",
        body: "Wadis are dry valleys that flood briefly after rain. Some keep permanent pools fed by springs, small oases for plants and wildlife in the mountains.",
        facts: ["Flash floods can arrive suddenly from rain falling far upstream.", "Wadi Wurayah in Fujairah was declared the UAE's first mountain protected area."],
        source: "Fujairah Municipality / Wadi Wurayah National Park; WWF-UAE",
      },
    ],
  },
  {
    id: "coast",
    num: "04",
    title: "Coast & Mangroves",
    titleAr: "الساحل والقرم",
    kicker: "The Arabian Gulf · Al Dhafra's shoreline",
    line: "A forest that grows in salt water, breathing through roots that point at the sky.",
    where: "Sheltered lagoons along the Abu Dhabi coast, including Al Dhafra's islands and the Marawah Marine Biosphere Reserve.",
    features: [
      {
        id: "mangrove",
        name: "Grey mangrove",
        nameAr: "القرم",
        body: "The grey mangrove (Avicennia marina) is the UAE's native mangrove. It pushes up pencil-like roots, pneumatophores, to breathe in waterlogged mud.",
        facts: ["It excretes excess salt through its leaves.", "Mangroves store large amounts of carbon in their mud (often called 'blue carbon').", "They shelter young fish and protect the coast from erosion."],
        source: "Environment Agency – Abu Dhabi (EAD), Abu Dhabi Blue Carbon Demonstration Project",
      },
      {
        id: "marawah",
        name: "Marawah Biosphere Reserve",
        nameAr: "محمية مروح للمحيط الحيوي",
        body: "Off Al Dhafra's coast, Marawah protects seagrass beds, coral reefs and mangroves. It is part of UNESCO's World Network of Biosphere Reserves.",
        facts: ["Seagrass meadows in Abu Dhabi's waters are among the most extensive in the Gulf.", "Islands in the reserve also hold archaeological sites."],
        source: "UNESCO Man and the Biosphere Programme; Environment Agency – Abu Dhabi",
      },
    ],
  },
  {
    id: "night",
    num: "05",
    title: "The Desert Night",
    titleAr: "ليل الصحراء",
    kicker: "Al Dhafra · under the stars",
    line: "Far from city lights, the desert sky still holds the stars that guided caravans and boats.",
    where: "The open desert of Al Dhafra, far from city light.",
    features: [
      {
        id: "star-names",
        name: "Stars with Arabic names",
        nameAr: "نجوم بأسماء عربية",
        body: "Many bright stars still carry Arabic names: Aldebaran (al-dabarān), Altair (al-ṭāʾir), Deneb (dhanab), Rigel (rijl). Navigators and herders used them to find their way and read the seasons.",
        facts: ["Arab astronomers catalogued and named hundreds of stars in the medieval period.", "Their names reached Europe through translated star catalogues."],
        source: "IAU Working Group on Star Names; history of astronomy references",
      },
      {
        id: "suhail",
        name: "Suhail (Canopus)",
        nameAr: "سهيل",
        body: "In Emirati tradition, the rising of Suhail low in the southern sky before dawn in late August signals that the worst of the summer heat is ending.",
        facts: ["Canopus is the second-brightest star in the night sky.", "From the UAE it never climbs far above the southern horizon."],
        source: "Emirati seasonal calendar traditions; astronomy references",
      },
    ],
  },
  {
    id: "towns",
    num: "06",
    title: "The Towns",
    titleAr: "المدن",
    kicker: "Al Dhafra region · Abu Dhabi",
    line: "Oasis villages, a festival town, a port of refineries and an island of pearl divers, spread across the largest region of Abu Dhabi.",
    where: "The Al Dhafra region covers the western part of the Emirate of Abu Dhabi, from Liwa in the south to the coast and islands in the north, and west to the border with Saudi Arabia. This model is stylised: town positions come from public coordinates, while the coastline, roads and buildings are simplified shapes generated in code.",
    features: [
      {
        id: "town-liwa",
        name: "Liwa",
        nameAr: "ليوا",
        body: "A crescent of oasis villages along the northern edge of the Rub' al Khali, with Mezaira'a as its largest town. Date palms are grown in the hollows between the dunes, and Moreeb Dune rises to the south.",
        facts: ["The Liwa Date Festival celebrates the harvest each summer.", "Liwa is linked to the history of the families who founded Abu Dhabi and Dubai."],
        source: "Abu Dhabi Department of Culture and Tourism (Liwa)",
        at: { lat: 23.13, lon: 53.79 },
      },
      {
        id: "town-madinat-zayed",
        name: "Madinat Zayed",
        nameAr: "مدينة زايد",
        body: "The administrative centre of the region: an inland town of homes, schools, markets and farms. Each winter it hosts the Al Dhafra Festival, known for camel contests and heritage markets.",
        facts: ["Seat of the Al Dhafra Region Municipality.", "The town is about an hour's drive north of Liwa."],
        source: "Al Dhafra Region Municipality; Al Dhafra Festival",
        at: { lat: 23.65, lon: 53.70 },
      },
      {
        id: "town-mirfa",
        name: "Mirfa",
        nameAr: "المرفأ",
        body: "A coastal town on the Arabian Gulf with a public beach and a walkway along the sea. Fishing and the sea have long shaped life here.",
        facts: ["It lies on the coast road between Abu Dhabi city and Ruwais."],
        source: "Al Dhafra Region Municipality",
        at: { lat: 24.10, lon: 53.45 },
      },
      {
        id: "town-ghayathi",
        name: "Ghayathi",
        nameAr: "غياثي",
        body: "An inland town between Madinat Zayed and the western coast, surrounded by desert and farms.",
        facts: ["Like other towns in the region, it serves the farms and smaller settlements around it."],
        source: "Al Dhafra Region Municipality",
        at: { lat: 23.84, lon: 52.81 },
      },
      {
        id: "town-ruwais",
        name: "Ruwais",
        nameAr: "الرويس",
        body: "An industrial town on the coast, built around a large oil refinery and petrochemical complex, with its own housing, schools and services.",
        facts: ["The Barakah nuclear energy plant lies further west along the coast."],
        source: "ADNOC; Emirates Nuclear Energy Corporation (Barakah)",
        at: { lat: 24.11, lon: 52.73 },
      },
      {
        id: "town-sila",
        name: "Sila",
        nameAr: "السلع",
        body: "The westernmost town of the UAE, near the border with Saudi Arabia and the Ghuwaifat crossing, on a quiet stretch of coast.",
        facts: ["The main road west to Saudi Arabia passes nearby."],
        source: "Al Dhafra Region Municipality",
        at: { lat: 24.05, lon: 51.77 },
      },
      {
        id: "town-delma",
        name: "Delma Island",
        nameAr: "جزيرة دلما",
        body: "An island off the coast that was a centre of the pearling trade. Archaeologists have found traces of settlement on Delma that are thousands of years old.",
        facts: ["Reached by ferry from the mainland.", "Old houses and mosques from the pearling era survive on the island."],
        source: "Abu Dhabi Department of Culture and Tourism (Delma)",
        at: { lat: 24.50, lon: 52.31 },
      },
      {
        id: "town-sir-bani-yas",
        name: "Sir Bani Yas Island",
        nameAr: "جزيرة صير بني ياس",
        body: "An island nature reserve where Arabian oryx, gazelles and other animals live in the wild. It also holds the remains of an early Christian monastery.",
        facts: ["The monastery remains are open to visitors."],
        source: "Abu Dhabi Department of Culture and Tourism (Sir Bani Yas)",
        at: { lat: 24.32, lon: 52.60 },
      },
    ],
  },
];

/** Scroll length of each chapter, relative to the others. The towns tour has eight stops, so it gets twice the room. */
export const CHAPTER_WEIGHTS = chapters.map((c) => (c.id === "towns" ? 5 : 1));
const TOTAL_WEIGHT = CHAPTER_WEIGHTS.reduce((a, b) => a + b, 0);
/** The landscape chapters travelled through the 3D terrain (the towns chapter is a separate model). */
export const LANDSCAPE_CHAPTERS = chapters.filter((c) => c.id !== "towns").length;

/** Scroll progress 0..1 → chapter position (e.g. 2.4 = 40% through the third chapter). */
export function chapterX(p: number) {
  let left = Math.min(0.99999, Math.max(0, p)) * TOTAL_WEIGHT;
  for (let i = 0; i < CHAPTER_WEIGHTS.length; i++) {
    if (left < CHAPTER_WEIGHTS[i]) return i + left / CHAPTER_WEIGHTS[i];
    left -= CHAPTER_WEIGHTS[i];
  }
  return CHAPTER_WEIGHTS.length - 0.00001;
}
/** Scroll progress at a point inside chapter i (where = 0..1). */
export function progressOf(i: number, where = 0) {
  const before = CHAPTER_WEIGHTS.slice(0, i).reduce((a, b) => a + b, 0);
  return (before + where * (CHAPTER_WEIGHTS[i] ?? 1)) / TOTAL_WEIGHT;
}
export const TOTAL_CHAPTER_WEIGHT = TOTAL_WEIGHT;
