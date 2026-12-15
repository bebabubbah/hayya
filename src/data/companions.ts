// Personal wildlife companions: 28 species recorded in the UAE and its waters, drawn as stylised 3D
// characters built in code (src/components/companion/character.ts). Presence in the UAE is labelled
// honestly: resident, breeding, migrant, reintroduced, rare, or historical (regionally extinct).
// Global status: IUCN Red List. UAE notes: UAE National Red List (2019), Environment Agency Abu Dhabi
// and published records. None of these species is claimed to live only in the UAE.

export type Habitat = "desert" | "mountains" | "coastal" | "marine" | "birds";
export type Presence = "resident" | "breeding" | "migrant" | "reintroduced" | "rare" | "historical";

export type Behaviour =
  | "graze"
  | "earFlick"
  | "tailWag"
  | "groom"
  | "sniff"
  | "howl"
  | "curl"
  | "noseTwitch"
  | "pushup"
  | "tongue"
  | "wiggle"
  | "headTilt"
  | "wingStretch"
  | "oneLeg"
  | "crestRaise"
  | "preen"
  | "paddle"
  | "swimArc"
  | "float";

export interface Coat {
  name: string;
  nameAr: string;
  base: string;
  belly: string;
  accent: string;
  dark: string;
}

export type Build =
  | {
      kind: "quad";
      body: [number, number];
      leg: number;
      legThick: number;
      neck: number;
      head: number;
      snout: number;
      ears: "pointed" | "tall" | "round" | "tufted" | "long";
      ear: number;
      horns?: "oryx" | "gazelle";
      tail: "bushy" | "tuft" | "short" | "puff" | "thin" | "long";
      spines?: boolean;
      stripes?: boolean;
      mask?: "oryx" | "gazelle" | "fox" | "caracal";
      mane?: boolean;
      hoof?: boolean;
    }
  | { kind: "reptile"; body: number; tail: number; head: "blunt" | "long" | "wedge"; spikyTail?: boolean; leg: number }
  | {
      kind: "bird";
      body: number;
      head: number;
      beak: "hook" | "curved" | "short" | "flamingo" | "cormorant" | "bustard";
      leg: number;
      neck: number;
      crest?: "hoopoe" | "houbara";
      tail: "fan" | "short" | "long";
      wingBars?: boolean;
      mask?: "falcon" | "osprey";
    }
  | { kind: "turtle"; shell: number; hawksbill?: boolean }
  | { kind: "dugong" }
  | { kind: "dolphin"; hump?: boolean; beak: number };

export interface Species {
  id: string;
  name: string;
  nameAr: string;
  scientific: string;
  habitats: Habitat[];
  presence: Presence;
  status: string;
  statusAr: string;
  desc: string;
  descAr: string;
  habitat: string;
  habitatAr: string;
  inUae: string;
  inUaeAr: string;
  facts: [string, string];
  factsAr: [string, string];
  build: Build;
  coats: Coat[];
  behaviours: Behaviour[];
}

const c = (name: string, nameAr: string, base: string, belly: string, accent: string, dark: string): Coat => ({ name, nameAr, base, belly, accent, dark });

const LC = ["Least Concern", "غير مهدد"] as const;
const NT = ["Near Threatened", "قريب من التهديد"] as const;
const VU = ["Vulnerable", "معرّض للخطر"] as const;
const EN = ["Endangered", "مهدد بالانقراض"] as const;
const CR = ["Critically Endangered", "مهدد بشدة بالانقراض"] as const;
const st = (s: readonly [string, string]) => ({ status: s[0], statusAr: s[1] });

export const species: Species[] = [
  // ─── desert and mountains ───
  {
    id: "oryx",
    name: "Arabian oryx",
    nameAr: "المها العربي",
    scientific: "Oryx leucoryx",
    habitats: ["desert"],
    presence: "reintroduced",
    ...st(VU),
    desc: "A calm white antelope with long straight horns, built for heat and distance.",
    descAr: "ظبي أبيض هادئ بقرنين طويلين مستقيمين، خُلق للحر والمسافات الطويلة.",
    habitat: "Gravel plains and sand desert",
    habitatAr: "السهول الحصوية والصحراء الرملية",
    inUae: "Bred in captivity and returned to protected areas such as the Arabian Oryx Protected Area and Sir Bani Yas.",
    inUaeAr: "رُبّي في الأسر وأُعيد إلى المحميات مثل محمية المها العربي وصير بني ياس.",
    facts: ["It was extinct in the wild by 1972 and is now listed as Vulnerable, one of conservation's great comebacks.", "Its white coat reflects sunlight and helps it stay cool."],
    factsAr: ["انقرض من البرية بحلول ١٩٧٢، وصار اليوم مصنّفاً «معرّضاً للخطر»، وهي من أعظم قصص العودة في صون الطبيعة.", "لونه الأبيض يعكس أشعة الشمس ويساعده على البقاء بارداً."],
    build: { kind: "quad", body: [1.25, 0.72], leg: 0.78, legThick: 0.1, neck: 0.5, head: 0.42, snout: 0.42, ears: "pointed", ear: 0.26, horns: "oryx", tail: "tuft", mask: "oryx", hoof: true },
    coats: [c("Desert white", "أبيض صحراوي", "#f1ece3", "#fbf8f2", "#3a3230", "#2b2422"), c("Warm cream", "كريمي دافئ", "#ebe0cc", "#f7f1e4", "#4a3a30", "#2d241e")],
    behaviours: ["graze", "earFlick", "tailWag"],
  },
  {
    id: "sand-gazelle",
    name: "Arabian sand gazelle",
    nameAr: "غزال الرمل العربي (الريم)",
    scientific: "Gazella marica",
    habitats: ["desert"],
    presence: "resident",
    ...st(VU),
    desc: "Pale, quick and alert, with lyre-shaped horns and a gentle face.",
    descAr: "فاتح اللون، سريع ويقِظ، بقرنين على شكل قيثارة ووجه لطيف.",
    habitat: "Open sand desert and gravel plains",
    habitatAr: "الصحراء الرملية المفتوحة والسهول الحصوية",
    inUae: "Lives in protected desert areas across Abu Dhabi.",
    inUaeAr: "يعيش في المناطق الصحراوية المحمية في أنحاء أبوظبي.",
    facts: ["It can go a long time without drinking, getting water from plants and dew.", "Its pale coat matches the sand it lives on."],
    factsAr: ["يقدر يصبر وقتاً طويلاً بدون شرب، فيأخذ الماء من النباتات والندى.", "لونه الفاتح يشبه الرمل الذي يعيش عليه."],
    build: { kind: "quad", body: [1.0, 0.6], leg: 0.82, legThick: 0.075, neck: 0.48, head: 0.38, snout: 0.36, ears: "tall", ear: 0.3, horns: "gazelle", tail: "short", mask: "gazelle", hoof: true },
    coats: [c("Sand", "رملي", "#e3c79c", "#faf4ea", "#8a6a48", "#3a2c22"), c("Pale dune", "كثيب فاتح", "#ecd8b4", "#fcf8f0", "#9a7a58", "#3f3226")],
    behaviours: ["earFlick", "graze", "tailWag"],
  },
  {
    id: "arabian-gazelle",
    name: "Arabian gazelle",
    nameAr: "الغزال العربي (الإدمي)",
    scientific: "Gazella arabica",
    habitats: ["mountains", "desert"],
    presence: "resident",
    ...st(VU),
    desc: "A darker, slender gazelle of rocky foothills, once called the mountain gazelle.",
    descAr: "غزال نحيل داكن اللون يعيش في سفوح الجبال الصخرية، كان يُعرف بغزال الجبل.",
    habitat: "Rocky foothills, gravel plains and acacia woodland",
    habitatAr: "السفوح الصخرية والسهول الحصوية وغابات السمر",
    inUae: "Known from the Hajar Mountains and desert sites; releases have helped it recover in reserves.",
    inUaeAr: "معروف في جبال الحجر وبعض المواقع الصحراوية، وساعدت عمليات الإطلاق على تعافيه في المحميات.",
    facts: ["It was recently recognised as its own species, separate from the mountain gazelle of the Levant.", "A dark band along its side separates its back from its white belly."],
    factsAr: ["صُنّف مؤخراً نوعاً مستقلاً عن غزال الجبل في بلاد الشام.", "شريط داكن على جنبه يفصل ظهره عن بطنه الأبيض."],
    build: { kind: "quad", body: [1.0, 0.6], leg: 0.84, legThick: 0.072, neck: 0.5, head: 0.37, snout: 0.38, ears: "tall", ear: 0.29, horns: "gazelle", tail: "short", mask: "gazelle", hoof: true },
    coats: [c("Hill brown", "بني جبلي", "#a87a52", "#f6efe4", "#5a3e2a", "#2b1f18"), c("Warm fawn", "أسمر دافئ", "#b88a5e", "#f8f2e8", "#6a4a32", "#2e221a")],
    behaviours: ["earFlick", "graze", "headTilt"],
  },
  {
    id: "red-fox",
    name: "Arabian red fox",
    nameAr: "الثعلب الأحمر العربي",
    scientific: "Vulpes vulpes arabica",
    habitats: ["desert"],
    presence: "resident",
    ...st(LC),
    desc: "Curious and clever, with big ears and a bushy white-tipped tail.",
    descAr: "فضولي وذكي، بأذنين كبيرتين وذيل كثيف طرفه أبيض.",
    habitat: "Deserts, farms and the edges of towns",
    habitatAr: "الصحارى والمزارع وأطراف المدن",
    inUae: "Common across the country, including Al Dhafra.",
    inUaeAr: "منتشر في أنحاء الدولة، ومنها الظفرة.",
    facts: ["The Arabian red fox is smaller and paler than red foxes in colder countries.", "Its large ears help it hear prey and lose heat."],
    factsAr: ["الثعلب الأحمر العربي أصغر وأفتح لوناً من الثعالب الحمراء في البلدان الباردة.", "أذناه الكبيرتان تساعدانه على سماع الفريسة والتخلص من الحرارة."],
    build: { kind: "quad", body: [0.9, 0.44], leg: 0.46, legThick: 0.07, neck: 0.22, head: 0.42, snout: 0.38, ears: "pointed", ear: 0.42, tail: "bushy", mask: "fox" },
    coats: [c("Desert red", "أحمر صحراوي", "#c8743e", "#f6ead8", "#2e2420", "#2a1e18"), c("Sandy", "رملي", "#d49a62", "#f8eee0", "#3a2c24", "#2a1e18")],
    behaviours: ["tailWag", "sniff", "earFlick"],
  },
  {
    id: "ruppell-fox",
    name: "Rüppell's fox",
    nameAr: "ثعلب روبل (ثعلب الرمل)",
    scientific: "Vulpes rueppellii",
    habitats: ["desert"],
    presence: "resident",
    ...st(LC),
    desc: "A small, pale sand fox with enormous ears and furry feet for soft sand.",
    descAr: "ثعلب رملي صغير وفاتح، بأذنين كبيرتين جداً وأقدام مكسوّة بالفرو للمشي على الرمل.",
    habitat: "Sand and gravel desert",
    habitatAr: "الصحراء الرملية والحصوية",
    inUae: "Lives in the inland deserts, including the dunes of Al Dhafra.",
    inUaeAr: "يعيش في الصحارى الداخلية، ومنها كثبان الظفرة.",
    facts: ["Fur on the soles of its feet works like snowshoes on hot sand.", "It is mostly active at night."],
    factsAr: ["الفرو تحت أقدامه يعمل مثل أحذية الثلج على الرمل الحار.", "ينشط غالباً في الليل."],
    build: { kind: "quad", body: [0.78, 0.4], leg: 0.44, legThick: 0.06, neck: 0.2, head: 0.4, snout: 0.34, ears: "pointed", ear: 0.56, tail: "bushy", mask: "fox" },
    coats: [c("Pale sand", "رملي فاتح", "#dfc6a0", "#fbf6ec", "#7a6a5a", "#2e2622"), c("Silver sand", "رملي فضي", "#cfc2ae", "#f8f5ee", "#6a6058", "#2a2420")],
    behaviours: ["earFlick", "sniff", "tailWag"],
  },
  {
    id: "sand-cat",
    name: "Sand cat",
    nameAr: "القط الرملي",
    scientific: "Felis margarita",
    habitats: ["desert"],
    presence: "rare",
    ...st(LC),
    desc: "A tiny wild cat with a wide face, low ears and a ringed tail.",
    descAr: "قط بري صغير بوجه عريض وأذنين منخفضتين وذيل مطوّق.",
    habitat: "Sandy plains and small dunes with low shrubs",
    habitatAr: "السهول الرملية والكثبان الصغيرة ذات الشجيرات المنخفضة",
    inUae: "Rare. Camera traps in the Baynouna protected area of Al Dhafra recorded three sand cats in 2015.",
    inUaeAr: "نادر. سجّلت كاميرات المراقبة في محمية بينونة بالظفرة ثلاثة قطط رملية في ٢٠١٥.",
    facts: ["It can live without drinking water, getting moisture from its prey.", "Thick fur on its paws protects them from hot sand."],
    factsAr: ["يقدر يعيش بدون شرب الماء، ويأخذ الرطوبة من فريسته.", "الفرو الكثيف على كفوفه يحميها من الرمل الحار."],
    build: { kind: "quad", body: [0.72, 0.42], leg: 0.36, legThick: 0.075, neck: 0.16, head: 0.5, snout: 0.16, ears: "round", ear: 0.3, tail: "long", stripes: true },
    coats: [c("Sandy grey", "رملي رمادي", "#d8c2a0", "#f7efe2", "#8a6e52", "#3a2e26"), c("Pale gold", "ذهبي فاتح", "#e0c696", "#faf2e4", "#946f48", "#3c2e22")],
    behaviours: ["groom", "earFlick", "tailWag"],
  },
  {
    id: "caracal",
    name: "Caracal",
    nameAr: "الوشق (عناق الأرض)",
    scientific: "Caracal caracal",
    habitats: ["mountains"],
    presence: "rare",
    ...st(LC),
    desc: "A sleek wild cat with long black ear tufts and a short tail.",
    descAr: "قط بري رشيق بخصلتين سوداوين طويلتين على أذنيه وذيل قصير.",
    habitat: "Rocky mountains, wadis and scrub",
    habitatAr: "الجبال الصخرية والأودية والشجيرات",
    inUae: "Rare, in the Hajar Mountains of the north and east, where camera traps have recorded it.",
    inUaeAr: "نادر، في جبال الحجر شمال الدولة وشرقها، حيث رصدته كاميرات المراقبة.",
    facts: ["It can leap high into the air to catch birds.", "Its name comes from the Turkish for 'black ear'."],
    factsAr: ["يقدر يقفز عالياً في الهواء ليصطاد الطيور.", "اسمه الإنجليزي من التركية ويعني «الأذن السوداء»."],
    build: { kind: "quad", body: [0.95, 0.5], leg: 0.55, legThick: 0.08, neck: 0.2, head: 0.44, snout: 0.18, ears: "tufted", ear: 0.42, tail: "short", mask: "caracal" },
    coats: [c("Tawny", "أصفر برتقالي", "#c58a54", "#f4e8d6", "#2a201c", "#1f1814"), c("Sand red", "أحمر رملي", "#b97a48", "#f2e4d0", "#2a201c", "#1f1814")],
    behaviours: ["earFlick", "groom", "headTilt"],
  },
  {
    id: "arabian-wolf",
    name: "Arabian wolf",
    nameAr: "الذئب العربي",
    scientific: "Canis lupus arabs",
    habitats: ["desert", "mountains"],
    presence: "historical",
    ...st(LC),
    desc: "A small, lean desert wolf with big ears, once part of the UAE's wild places.",
    descAr: "ذئب صحراوي صغير ونحيل بأذنين كبيرتين، كان جزءاً من برية الإمارات.",
    habitat: "Deserts and mountains",
    habitatAr: "الصحارى والجبال",
    inUae: "Historical: the UAE National Red List (2019) treats it as regionally extinct in the wild. It survives in neighbouring countries and in captive breeding.",
    inUaeAr: "سجل تاريخي: تعدّه القائمة الحمراء الوطنية للإمارات (٢٠١٩) منقرضاً محلياً من البرية. ما زال يعيش في دول مجاورة وفي برامج الإكثار.",
    facts: ["It is one of the smallest wolves, adapted to heat with large ears and a short coat.", "Global status is for the grey wolf as a species."],
    factsAr: ["من أصغر الذئاب، تكيّف مع الحر بأذنين كبيرتين وفرو قصير.", "الحالة العالمية للذئب الرمادي كنوع."],
    build: { kind: "quad", body: [1.0, 0.52], leg: 0.56, legThick: 0.08, neck: 0.26, head: 0.42, snout: 0.4, ears: "pointed", ear: 0.36, tail: "bushy" },
    coats: [c("Desert grey", "رمادي صحراوي", "#b8a58c", "#ece2d2", "#5a4c40", "#2a221c"), c("Sandy grey", "رمادي رملي", "#c4ae90", "#f0e6d6", "#62523f", "#2c231c")],
    behaviours: ["howl", "sniff", "tailWag"],
  },
  {
    id: "striped-hyena",
    name: "Striped hyena",
    nameAr: "الضبع المخطط",
    scientific: "Hyaena hyaena",
    habitats: ["desert", "mountains"],
    presence: "historical",
    ...st(NT),
    desc: "A shaggy night wanderer with a striped coat and a mane along its back.",
    descAr: "متجوّل ليلي أشعث بفرو مخطط وعُرف على ظهره.",
    habitat: "Arid hills, wadis and desert edges",
    habitatAr: "التلال الجافة والأودية وأطراف الصحراء",
    inUae: "Historical: the last unconfirmed signs were reported in 1996–1999, and it is assessed as possibly regionally extinct.",
    inUaeAr: "سجل تاريخي: آخر علامات غير مؤكدة رُصدت بين ١٩٩٦ و١٩٩٩، ويُصنّف على أنه ربما انقرض محلياً.",
    facts: ["It raises its mane to look bigger when it feels threatened.", "It cleans up the desert by eating carrion."],
    factsAr: ["يرفع عُرفه ليبدو أكبر حين يشعر بالخطر.", "ينظّف الصحراء بأكل الجيف."],
    build: { kind: "quad", body: [1.0, 0.6], leg: 0.54, legThick: 0.09, neck: 0.24, head: 0.44, snout: 0.34, ears: "pointed", ear: 0.32, tail: "bushy", stripes: true, mane: true },
    coats: [c("Striped grey", "رمادي مخطط", "#bcae96", "#e8dfcf", "#3e3630", "#24201c"), c("Warm buff", "بيج دافئ", "#c9b496", "#eee4d2", "#443a30", "#26201a")],
    behaviours: ["sniff", "headTilt", "tailWag"],
  },
  {
    id: "arabian-hare",
    name: "Arabian hare",
    nameAr: "الأرنب البري العربي",
    scientific: "Lepus capensis",
    habitats: ["desert"],
    presence: "resident",
    ...st(LC),
    desc: "Long ears, long legs and a twitching nose, always ready to bolt.",
    descAr: "أذنان طويلتان وأرجل طويلة وأنف لا يهدأ، دائماً مستعد للانطلاق.",
    habitat: "Gravel plains and desert with shrubs",
    habitatAr: "السهول الحصوية والصحراء ذات الشجيرات",
    inUae: "Found across the country's deserts.",
    inUaeAr: "موجود في صحارى الدولة كلها.",
    facts: ["Its huge ears act like radiators to shed heat.", "Hares are born with fur and open eyes, unlike rabbits."],
    factsAr: ["أذناه الكبيرتان تعملان مثل المبرّد لطرد الحرارة.", "صغار الأرانب البرية تولد بفرو وعيون مفتوحة، بعكس الأرانب الأليفة."],
    build: { kind: "quad", body: [0.7, 0.48], leg: 0.38, legThick: 0.07, neck: 0.12, head: 0.4, snout: 0.18, ears: "long", ear: 0.62, tail: "puff" },
    coats: [c("Sandy brown", "بني رملي", "#c4a27a", "#f4ece0", "#5a4634", "#2a2018"), c("Grey sand", "رمادي رملي", "#b8a58e", "#f0e8dc", "#544638", "#2a221c")],
    behaviours: ["noseTwitch", "earFlick", "sniff"],
  },
  {
    id: "brandts-hedgehog",
    name: "Brandt's hedgehog",
    nameAr: "قنفذ براندت",
    scientific: "Paraechinus hypomelas",
    habitats: ["mountains"],
    presence: "resident",
    ...st(LC),
    desc: "A dark-spined hedgehog of the rocky mountains with big ears.",
    descAr: "قنفذ داكن الأشواك يعيش في الجبال الصخرية، بأذنين كبيرتين.",
    habitat: "Rocky mountain slopes and wadis",
    habitatAr: "المنحدرات الجبلية الصخرية والأودية",
    inUae: "Lives in the Hajar Mountains.",
    inUaeAr: "يعيش في جبال الحجر.",
    facts: ["It rolls into a spiny ball when it feels threatened.", "Its spines are among the darkest of any hedgehog."],
    factsAr: ["يتكوّر كرة شائكة حين يشعر بالخطر.", "أشواكه من أغمق أشواك القنافذ."],
    build: { kind: "quad", body: [0.6, 0.42], leg: 0.16, legThick: 0.06, neck: 0.05, head: 0.34, snout: 0.26, ears: "round", ear: 0.26, tail: "short", spines: true },
    coats: [c("Dark spines", "أشواك داكنة", "#3e3430", "#d8c6b0", "#2a2220", "#1a1614"), c("Brown spines", "أشواك بنية", "#5a4636", "#ddcab2", "#30261e", "#1a1614")],
    behaviours: ["sniff", "curl", "noseTwitch"],
  },
  {
    id: "desert-hedgehog",
    name: "Desert hedgehog",
    nameAr: "القنفذ الصحراوي",
    scientific: "Paraechinus aethiopicus",
    habitats: ["desert"],
    presence: "resident",
    ...st(LC),
    desc: "A pale, round little hedgehog with a white face and a busy nose.",
    descAr: "قنفذ صغير مدوّر فاتح اللون بوجه أبيض وأنف لا يتوقف عن الشم.",
    habitat: "Sandy and gravel desert, gardens and farms",
    habitatAr: "الصحراء الرملية والحصوية والحدائق والمزارع",
    inUae: "Found in deserts and farm areas across the country.",
    inUaeAr: "موجود في الصحارى ومناطق المزارع في أنحاء الدولة.",
    facts: ["It eats beetles, scorpions and other small creatures.", "It shelters in burrows during the hottest hours."],
    factsAr: ["يأكل الخنافس والعقارب ومخلوقات صغيرة أخرى.", "يحتمي في الجحور في أشد ساعات الحر."],
    build: { kind: "quad", body: [0.58, 0.44], leg: 0.15, legThick: 0.06, neck: 0.05, head: 0.34, snout: 0.24, ears: "round", ear: 0.22, tail: "short", spines: true },
    coats: [c("Pale spines", "أشواك فاتحة", "#cbb69a", "#f8f1e6", "#8a7660", "#2a221c"), c("Banded", "أشواك مخططة", "#b9a084", "#f6eee2", "#6e5c4a", "#2a221c")],
    behaviours: ["sniff", "noseTwitch", "curl"],
  },
  {
    id: "dhub",
    name: "Spiny-tailed lizard (Dhub)",
    nameAr: "الضب",
    scientific: "Uromastyx aegyptia",
    habitats: ["desert"],
    presence: "resident",
    ...st(VU),
    desc: "A sturdy plant-eating lizard with a club of spines on its tail.",
    descAr: "سحلية قوية آكلة للنباتات بذيل مليء بالأشواك.",
    habitat: "Gravel plains and firm sand, in burrows",
    habitatAr: "السهول الحصوية والرمل المتماسك، في الجحور",
    inUae: "Widespread on gravel plains; its burrows are a familiar sight in the desert.",
    inUaeAr: "منتشر في السهول الحصوية، وجحوره منظر مألوف في الصحراء.",
    facts: ["It changes colour, getting brighter as it warms up in the sun.", "It blocks its burrow with its spiny tail."],
    factsAr: ["يتغيّر لونه ويصير أفتح كلما دفئ في الشمس.", "يسدّ جحره بذيله الشائك."],
    build: { kind: "reptile", body: 0.8, tail: 0.6, head: "blunt", spikyTail: true, leg: 0.16 },
    coats: [c("Sun-warmed", "مشمّس", "#d2b56e", "#efe0b6", "#7a6a3e", "#2e281a"), c("Cool morning", "صباح بارد", "#8c8a74", "#cfc8aa", "#5a5644", "#26241c")],
    behaviours: ["pushup", "headTilt", "tongue"],
  },
  {
    id: "desert-monitor",
    name: "Desert monitor",
    nameAr: "الورل الصحراوي",
    scientific: "Varanus griseus",
    habitats: ["desert"],
    presence: "resident",
    ...st(LC),
    desc: "A long, patient hunter that tastes the air with a forked tongue.",
    descAr: "صياد طويل وصبور يتذوّق الهواء بلسانه المشقوق.",
    habitat: "Sand dunes and gravel desert",
    habitatAr: "الكثبان الرملية والصحراء الحصوية",
    inUae: "Found in the sandy deserts, including Al Dhafra.",
    inUaeAr: "يعيش في الصحارى الرملية، ومنها الظفرة.",
    facts: ["It can be over a metre long, much of it tail.", "Its forked tongue collects scents to find prey."],
    factsAr: ["قد يتجاوز طوله المتر، وأغلبه ذيل.", "لسانه المشقوق يجمع الروائح ليجد الفريسة."],
    build: { kind: "reptile", body: 0.9, tail: 1.1, head: "long", leg: 0.18 },
    coats: [c("Banded sand", "رملي مخطط", "#b49a6c", "#e4d4ae", "#6e5a3c", "#2a2418"), c("Grey sand", "رمادي رملي", "#a49a82", "#dcd2b8", "#5e5442", "#26221a")],
    behaviours: ["tongue", "headTilt", "sniff"],
  },
  {
    id: "sandfish",
    name: "Sandfish skink",
    nameAr: "السقنقور (سمكة الرمل)",
    scientific: "Scincus mitranus",
    habitats: ["desert"],
    presence: "resident",
    ...st(LC),
    desc: "A shiny little lizard that 'swims' through loose sand.",
    descAr: "سحلية صغيرة لامعة «تسبح» داخل الرمل الناعم.",
    habitat: "Loose sand dunes",
    habitatAr: "الكثبان الرملية الناعمة",
    inUae: "Lives in the dune deserts of the UAE.",
    inUaeAr: "تعيش في صحارى الكثبان في الإمارات.",
    facts: ["Its wedge-shaped snout and smooth scales let it dive into sand in a second.", "It wriggles through sand like a fish through water."],
    factsAr: ["أنفها الإسفيني وحراشفها الملساء تجعلها تغوص في الرمل في ثانية.", "تتلوّى في الرمل مثل السمكة في الماء."],
    build: { kind: "reptile", body: 0.62, tail: 0.38, head: "wedge", leg: 0.1 },
    coats: [c("Golden sand", "رملي ذهبي", "#e2c27e", "#f8ecd0", "#b07a3e", "#3a2c1a"), c("Orange bands", "مخطط برتقالي", "#e0b070", "#f6e8cc", "#a8642e", "#3a2a1a")],
    behaviours: ["wiggle", "headTilt", "tongue"],
  },

  // ─── birds ───
  {
    id: "saker",
    name: "Saker falcon",
    nameAr: "الصقر الحر",
    scientific: "Falco cherrug",
    habitats: ["birds", "desert"],
    presence: "migrant",
    ...st(EN),
    desc: "A powerful brown falcon, central to the heritage of Arabian falconry.",
    descAr: "صقر بني قوي، في قلب تراث الصقارة العربية.",
    habitat: "Open desert and plains",
    habitatAr: "الصحراء المفتوحة والسهول",
    inUae: "A scarce winter visitor in the wild; much loved in falconry, which UNESCO lists as living heritage.",
    inUaeAr: "زائر شتوي قليل في البرية، ومحبوب جداً في الصقارة المدرجة لدى اليونسكو تراثاً حياً.",
    facts: ["Falcons are released back to the wild in the UAE's Sheikh Zayed Falcon Release Programme.", "It can dive at very high speeds to catch prey."],
    factsAr: ["تُطلق الصقور إلى البرية ضمن برنامج الشيخ زايد لإطلاق الصقور.", "ينقضّ بسرعة كبيرة جداً ليصطاد فريسته."],
    build: { kind: "bird", body: 0.6, head: 0.36, beak: "hook", leg: 0.22, neck: 0.1, tail: "long", mask: "falcon" },
    coats: [c("Brown", "بني", "#9a7254", "#f0e2cc", "#5a3e2a", "#2a1e16"), c("Pale", "فاتح", "#c8aa86", "#f6ecdc", "#7a5a40", "#2e221a")],
    behaviours: ["wingStretch", "headTilt", "preen"],
  },
  {
    id: "peregrine",
    name: "Peregrine falcon",
    nameAr: "الشاهين",
    scientific: "Falco peregrinus",
    habitats: ["birds", "coastal"],
    presence: "migrant",
    ...st(LC),
    desc: "Slate-grey back, dark moustache, and the fastest dive of any animal.",
    descAr: "ظهر رمادي داكن وشارب أسود، وأسرع انقضاض بين كل الحيوانات.",
    habitat: "Coasts, cliffs and cities",
    habitatAr: "السواحل والمنحدرات والمدن",
    inUae: "A winter visitor and passage migrant, often along the coast.",
    inUaeAr: "زائر شتوي وعابر في الهجرة، غالباً على امتداد الساحل.",
    facts: ["In a hunting dive it can exceed 300 km/h.", "Peregrines are prized in Arabian falconry."],
    factsAr: ["في انقضاضه للصيد قد يتجاوز ٣٠٠ كم في الساعة.", "الشاهين له مكانة كبيرة في الصقارة العربية."],
    build: { kind: "bird", body: 0.56, head: 0.34, beak: "hook", leg: 0.2, neck: 0.08, tail: "short", mask: "falcon", wingBars: true },
    coats: [c("Slate", "رمادي داكن", "#5e6670", "#f1ebe0", "#2a2e34", "#1c1e22"), c("Blue-grey", "رمادي مزرق", "#6c7684", "#f3ede4", "#30363e", "#1c1e22")],
    behaviours: ["headTilt", "wingStretch", "preen"],
  },
  {
    id: "houbara",
    name: "Asian houbara bustard",
    nameAr: "الحبارى",
    scientific: "Chlamydotis macqueenii",
    habitats: ["birds", "desert"],
    presence: "migrant",
    ...st(VU),
    desc: "A sandy ground bird with a black-and-white ruff it shows off in display.",
    descAr: "طائر أرضي رملي اللون بطوق أبيض وأسود يستعرض به.",
    habitat: "Open desert and gravel plains",
    habitatAr: "الصحراء المفتوحة والسهول الحصوية",
    inUae: "A winter visitor; captive-bred birds are released in Abu Dhabi to support wild populations.",
    inUaeAr: "زائر شتوي؛ وتُطلق طيور مُكثّرة في الأسر في أبوظبي لدعم أعدادها في البرية.",
    facts: ["It rarely flies, preferring to walk and run.", "It gets most of its water from food."],
    factsAr: ["نادراً ما يطير، ويفضّل المشي والجري.", "يأخذ أغلب الماء من طعامه."],
    build: { kind: "bird", body: 0.7, head: 0.3, beak: "bustard", leg: 0.36, neck: 0.3, crest: "houbara", tail: "short" },
    coats: [c("Sandy", "رملي", "#cfb58a", "#f7f1e6", "#2a2622", "#1e1a16"), c("Warm buff", "بيج دافئ", "#c9a87a", "#f6efe2", "#2a2622", "#1e1a16")],
    behaviours: ["crestRaise", "headTilt", "preen"],
  },
  {
    id: "flamingo",
    name: "Greater flamingo",
    nameAr: "النحام الكبير (الفلامنجو)",
    scientific: "Phoenicopterus roseus",
    habitats: ["birds", "coastal"],
    presence: "breeding",
    ...st(LC),
    desc: "A tall pink wader that rests on one leg and feeds upside down.",
    descAr: "طائر خوّاض وردي طويل يستريح على رجل واحدة ويأكل ورأسه مقلوب.",
    habitat: "Lagoons, mudflats and salt flats",
    habitatAr: "البحيرات الساحلية والسهول الطينية والسباخ",
    inUae: "Common in winter, and it has bred at the Al Wathba Wetland Reserve in Abu Dhabi.",
    inUaeAr: "شائع في الشتاء، وقد تكاثر في محمية الوثبة للأراضي الرطبة في أبوظبي.",
    facts: ["Its pink colour comes from pigments in the tiny shrimp and algae it eats.", "It filters food from water with its bent beak."],
    factsAr: ["لونه الوردي من أصباغ في الروبيان الصغير والطحالب التي يأكلها.", "يصفّي طعامه من الماء بمنقاره المنحني."],
    build: { kind: "bird", body: 0.62, head: 0.26, beak: "flamingo", leg: 1.0, neck: 0.8, tail: "short" },
    coats: [c("Soft pink", "وردي ناعم", "#f0b8b4", "#f8d8d2", "#2a2224", "#1e1a1c"), c("Pale", "فاتح", "#f4d2cc", "#faeae6", "#2a2224", "#1e1a1c")],
    behaviours: ["oneLeg", "preen", "headTilt"],
  },
  {
    id: "socotra-cormorant",
    name: "Socotra cormorant",
    nameAr: "غاق سقطرى",
    scientific: "Phalacrocorax nigrogularis",
    habitats: ["birds", "coastal", "marine"],
    presence: "breeding",
    ...st(VU),
    desc: "A glossy black seabird that dives for fish and nests in huge island colonies.",
    descAr: "طائر بحري أسود لامع يغوص لصيد السمك ويعشّش في مستعمرات كبيرة على الجزر.",
    habitat: "Coastal waters and offshore islands",
    habitatAr: "المياه الساحلية والجزر البحرية",
    inUae: "Breeds on islands off Abu Dhabi, including in Al Dhafra; a species of the Gulf region.",
    inUaeAr: "يتكاثر على جزر قبالة أبوظبي ومنها جزر في الظفرة، وهو من طيور منطقة الخليج.",
    facts: ["It spreads its wings to dry them after diving.", "Most of the world's population lives in and around the Gulf."],
    factsAr: ["يفرد جناحيه ليجففهما بعد الغوص.", "أغلب أعداده في العالم تعيش في الخليج وما حوله."],
    build: { kind: "bird", body: 0.66, head: 0.28, beak: "cormorant", leg: 0.18, neck: 0.42, tail: "long" },
    coats: [c("Glossy black", "أسود لامع", "#2e3236", "#4a4e52", "#1a1c1e", "#121416"), c("Young brown", "بني صغير", "#6a5e52", "#c8bca8", "#3a332c", "#1e1a16")],
    behaviours: ["wingStretch", "preen", "headTilt"],
  },
  {
    id: "babbler",
    name: "Arabian babbler",
    nameAr: "الثرثار العربي",
    scientific: "Argya squamiceps",
    habitats: ["birds", "desert"],
    presence: "resident",
    ...st(LC),
    desc: "A chatty brown bird that lives in close family groups.",
    descAr: "طائر بني كثير الكلام يعيش في مجموعات عائلية متماسكة.",
    habitat: "Acacia scrub, ghaf woodland and wadis",
    habitatAr: "شجيرات السمر وغابات الغاف والأودية",
    inUae: "A resident of desert scrub and ghaf woodland.",
    inUaeAr: "مقيم في شجيرات الصحراء وغابات الغاف.",
    facts: ["Group members take turns as lookouts and share food.", "They often bathe in sand together."],
    factsAr: ["أفراد المجموعة يتناوبون على الحراسة ويتقاسمون الطعام.", "كثيراً ما يستحمّون بالرمل مع بعض."],
    build: { kind: "bird", body: 0.46, head: 0.3, beak: "short", leg: 0.18, neck: 0.06, tail: "long" },
    coats: [c("Earth brown", "بني ترابي", "#9a8268", "#d8c8b0", "#5e4c3c", "#2a2018"), c("Sandy brown", "بني رملي", "#a88e70", "#e0d0b8", "#62503e", "#2a2018")],
    behaviours: ["headTilt", "preen", "wingStretch"],
  },
  {
    id: "hoopoe",
    name: "Eurasian hoopoe",
    nameAr: "الهدهد",
    scientific: "Upupa epops",
    habitats: ["birds"],
    presence: "resident",
    ...st(LC),
    desc: "A cinnamon bird with a fan crest and black-and-white wings.",
    descAr: "طائر بلون القرفة بتاج يشبه المروحة وجناحين أبيض وأسود.",
    habitat: "Farms, gardens and open country",
    habitatAr: "المزارع والحدائق والأراضي المفتوحة",
    inUae: "A breeding resident and a common migrant.",
    inUaeAr: "مقيم يتكاثر، ومهاجر شائع أيضاً.",
    facts: ["It raises its crest when excited or landing.", "It probes the ground with its long curved beak for insects."],
    factsAr: ["يرفع تاجه حين يتحمّس أو يحط.", "ينقّب في الأرض بمنقاره الطويل المنحني بحثاً عن الحشرات."],
    build: { kind: "bird", body: 0.5, head: 0.3, beak: "curved", leg: 0.18, neck: 0.1, crest: "hoopoe", tail: "short", wingBars: true },
    coats: [c("Cinnamon", "قرفة", "#d49a6a", "#ecc8a4", "#1e1a18", "#161412"), c("Pale peach", "خوخي فاتح", "#ddaa80", "#f0d4b6", "#1e1a18", "#161412")],
    behaviours: ["crestRaise", "headTilt", "preen"],
  },
  {
    id: "osprey",
    name: "Osprey",
    nameAr: "العقاب النساري",
    scientific: "Pandion haliaetus",
    habitats: ["birds", "coastal"],
    presence: "breeding",
    ...st(LC),
    desc: "A fish-catching hawk with a white head and a dark eye stripe.",
    descAr: "صقر صيّاد للسمك برأس أبيض وخط داكن عبر العين.",
    habitat: "Coasts, islands and mangroves",
    habitatAr: "السواحل والجزر وأشجار القرم",
    inUae: "Breeds on the coast and offshore islands, building large nests.",
    inUaeAr: "يتكاثر على الساحل والجزر البحرية ويبني أعشاشاً كبيرة.",
    facts: ["It plunges feet-first into water to catch fish.", "Spiny pads on its feet help it grip slippery fish."],
    factsAr: ["يغطس بقدميه أولاً في الماء ليصطاد السمك.", "وسائد شوكية في قدميه تساعده على الإمساك بالسمك الزلق."],
    build: { kind: "bird", body: 0.62, head: 0.34, beak: "hook", leg: 0.2, neck: 0.1, tail: "short", mask: "osprey" },
    coats: [c("Brown and white", "بني وأبيض", "#5e4a3a", "#f6f2ea", "#2a221c", "#1a1612"), c("Dark brown", "بني داكن", "#4e3e32", "#f2ede4", "#241e18", "#161210")],
    behaviours: ["wingStretch", "headTilt", "preen"],
  },

  // ─── coast and sea ───
  {
    id: "hawksbill",
    name: "Hawksbill turtle",
    nameAr: "السلحفاة صقرية المنقار",
    scientific: "Eretmochelys imbricata",
    habitats: ["marine", "coastal"],
    presence: "breeding",
    ...st(CR),
    desc: "A sea turtle with a beautiful patterned shell and a pointed, bird-like beak.",
    descAr: "سلحفاة بحرية بدرقة منقوشة جميلة ومنقار مدبّب يشبه منقار الطير.",
    habitat: "Coral reefs and rocky coasts",
    habitatAr: "الشعاب المرجانية والسواحل الصخرية",
    inUae: "Nests on beaches of Abu Dhabi's islands; nesting sites are protected.",
    inUaeAr: "تعشّش على شواطئ جزر أبوظبي، ومواقع تعشيشها محمية.",
    facts: ["It feeds mainly on sponges on coral reefs.", "Females return to nest near the beaches where they hatched."],
    factsAr: ["تتغذى أساساً على الإسفنج في الشعاب المرجانية.", "ترجع الإناث للتعشيش قرب الشواطئ التي فقست فيها."],
    build: { kind: "turtle", shell: 0.9, hawksbill: true },
    coats: [c("Tortoiseshell", "درقة منقوشة", "#7a5232", "#e6d0a0", "#c08a4a", "#2e2014"), c("Amber", "كهرماني", "#8a6034", "#ead6a8", "#d09a54", "#2e2014")],
    behaviours: ["paddle", "headTilt", "float"],
  },
  {
    id: "green-turtle",
    name: "Green turtle",
    nameAr: "السلحفاة الخضراء",
    scientific: "Chelonia mydas",
    habitats: ["marine"],
    presence: "resident",
    ...st(EN),
    desc: "A gentle, round-headed sea turtle that grazes on seagrass.",
    descAr: "سلحفاة بحرية هادئة برأس مدوّر، ترعى الأعشاب البحرية.",
    habitat: "Seagrass beds and shallow coastal waters",
    habitatAr: "مروج الأعشاب البحرية والمياه الساحلية الضحلة",
    inUae: "Feeds in the seagrass meadows of Abu Dhabi's waters.",
    inUaeAr: "تتغذى في مروج الأعشاب البحرية في مياه أبوظبي.",
    facts: ["It is named for the green colour of its body fat, from its seagrass diet.", "Adults can hold their breath for hours while resting."],
    factsAr: ["سُمّيت بهذا الاسم بسبب لون دهونها الأخضر من غذائها على الأعشاب البحرية.", "تقدر البالغة تحبس نفسها ساعات وهي مستريحة."],
    build: { kind: "turtle", shell: 1.0 },
    coats: [c("Olive", "زيتوني", "#6e6a3e", "#d8d0a0", "#a69a5a", "#262414"), c("Brown olive", "زيتوني بني", "#76603a", "#dccca0", "#aa8e56", "#2a2214")],
    behaviours: ["paddle", "float", "headTilt"],
  },
  {
    id: "dugong",
    name: "Dugong",
    nameAr: "الأطوم (بقرة البحر)",
    scientific: "Dugong dugon",
    habitats: ["marine"],
    presence: "resident",
    ...st(VU),
    desc: "A peaceful sea mammal with a whiskered snout that grazes seagrass.",
    descAr: "حيوان بحري ثديي مسالم بخطم ذي شوارب، يرعى الأعشاب البحرية.",
    habitat: "Shallow seagrass meadows",
    habitatAr: "مروج الأعشاب البحرية الضحلة",
    inUae: "Abu Dhabi's waters hold one of the largest dugong populations in the world, around the Marawah and Bu Tinah areas.",
    inUaeAr: "تضم مياه أبوظبي من أكبر تجمعات الأطوم في العالم، حول مروح وبوطينة.",
    facts: ["It can live for 70 years.", "Its tail is fluked like a dolphin's, not rounded like a manatee's."],
    factsAr: ["قد يعيش ٧٠ سنة.", "ذيله مشقوق مثل ذيل الدلفين، وليس مدوّراً مثل خروف البحر."],
    build: { kind: "dugong" },
    coats: [c("Sea grey", "رمادي بحري", "#9a948c", "#c8c0b4", "#6e6860", "#2a2826"), c("Warm grey", "رمادي دافئ", "#a49a8e", "#d0c6b8", "#746a60", "#2a2826")],
    behaviours: ["float", "paddle", "headTilt"],
  },
  {
    id: "bottlenose",
    name: "Indo-Pacific bottlenose dolphin",
    nameAr: "الدلفين قاروري الأنف",
    scientific: "Tursiops aduncus",
    habitats: ["marine"],
    presence: "resident",
    ...st(NT),
    desc: "A playful grey dolphin with a short beak and a curved fin.",
    descAr: "دلفين رمادي مرح بمنقار قصير وزعنفة منحنية.",
    habitat: "Coastal and shallow waters",
    habitatAr: "المياه الساحلية والضحلة",
    inUae: "Lives along the UAE's coasts in the Gulf and Gulf of Oman.",
    inUaeAr: "يعيش على سواحل الإمارات في الخليج العربي وخليج عُمان.",
    facts: ["Each dolphin has its own signature whistle, like a name.", "Older adults develop spots on their belly."],
    factsAr: ["لكل دلفين صفير خاص به يشبه الاسم.", "تظهر بقع على بطون البالغين الكبار."],
    build: { kind: "dolphin", beak: 0.32 },
    coats: [c("Grey", "رمادي", "#7c8892", "#e6e8e8", "#55606a", "#2a3036"), c("Light grey", "رمادي فاتح", "#94a0a8", "#eef0f0", "#64707a", "#2a3036")],
    behaviours: ["swimArc", "float", "headTilt"],
  },
  {
    id: "humpback-dolphin",
    name: "Indian Ocean humpback dolphin",
    nameAr: "الدلفين الأحدب",
    scientific: "Sousa plumbea",
    habitats: ["marine", "coastal"],
    presence: "resident",
    ...st(EN),
    desc: "A shy coastal dolphin with a hump below its fin and a long beak.",
    descAr: "دلفين ساحلي خجول بحدبة تحت زعنفته ومنقار طويل.",
    habitat: "Shallow coastal waters and mangrove channels",
    habitatAr: "المياه الساحلية الضحلة وقنوات القرم",
    inUae: "Found in Abu Dhabi's shallow coastal waters, close to shore.",
    inUaeAr: "يعيش في المياه الساحلية الضحلة في أبوظبي، قريباً من الشاطئ.",
    facts: ["It lives closer to the shore than most dolphins.", "Older animals can turn pale, almost pinkish."],
    factsAr: ["يعيش أقرب إلى الشاطئ من أغلب الدلافين.", "الكبار منه قد يصير لونهم فاتحاً يميل للوردي."],
    build: { kind: "dolphin", beak: 0.46, hump: true },
    coats: [c("Lead grey", "رمادي رصاصي", "#7a7e86", "#dcdcdc", "#565a62", "#2a2c30"), c("Pale pink-grey", "رمادي وردي", "#b4a8a8", "#efe6e4", "#8a7e7e", "#2e2a2a")],
    behaviours: ["swimArc", "headTilt", "float"],
  },
];

export const speciesById = (id: string | undefined) => species.find((s) => s.id === id);

export const HABITAT_FILTERS: Habitat[] = ["desert", "mountains", "coastal", "marine", "birds"];

// ─── a person's companion ───
export type EyeStyle = "round" | "almond" | "sleepy";
export type Expression = "happy" | "curious" | "calm" | "sleepy";
export type Accessory = "none" | "scarf" | "sadu" | "leaf" | "satchel" | "hat";

export interface CompanionLook {
  eyes: EyeStyle;
  eyeColour: string;
  coat: number;
  expression: Expression;
  accessory: Accessory;
  scarfColour: string;
}

export interface WildCompanion {
  speciesId: string;
  name: string;
  look: CompanionLook;
  /** A small rendered portrait (PNG data URL) for avatars, made when saved. */
  thumb?: string;
  createdAt: string;
  updatedAt: string;
}

export const EYE_COLOURS = ["#3b2a1e", "#6b4a2a", "#c08a2b", "#2f4a3a", "#2a3550", "#1c1c1c"];
export const SCARF_COLOURS = ["#9c3b2e", "#3f5b4a", "#c49a3a", "#2f4058", "#7a4a6a", "#efe6d6"];

export const defaultLook = (s: Species): CompanionLook => ({
  eyes: "round",
  eyeColour: s.build.kind === "bird" ? "#c08a2b" : "#3b2a1e",
  coat: 0,
  expression: "happy",
  accessory: "none",
  scarfColour: SCARF_COLOURS[0],
});

/** Accessories that suit a species' body (no scarves on fish-shaped bodies, no hats on dolphins). */
export function accessoriesFor(s: Species): Accessory[] {
  const k = s.build.kind;
  if (k === "dolphin" || k === "dugong" || k === "turtle") return ["none", "leaf"];
  if (k === "reptile") return ["none", "leaf", "hat"];
  if (k === "bird") return ["none", "scarf", "sadu", "leaf"];
  return ["none", "scarf", "sadu", "leaf", "satchel", "hat"];
}
