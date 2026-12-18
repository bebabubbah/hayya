// The seven emirates and the cities and areas people pick when they set a location.
// Centres are approximate town centres (for the map camera and for "nearest area"), not addresses.
// Al Dhafra's towns are part of Abu Dhabi, so the content that started there stays where it is.

export type Emirate = "Abu Dhabi" | "Dubai" | "Sharjah" | "Ajman" | "Umm Al Quwain" | "Ras Al Khaimah" | "Fujairah";

export interface UaeArea {
  name: string;
  ar: string;
  c: [number, number];
  /** A sub-region inside the emirate, e.g. Al Dhafra or Al Ain region. */
  region?: string;
}

export interface EmirateInfo {
  id: Emirate;
  ar: string;
  center: [number, number];
  zoom: number;
  areas: UaeArea[];
}

export const EMIRATES: EmirateInfo[] = [
  {
    id: "Abu Dhabi",
    ar: "أبوظبي",
    center: [24.2, 54.6],
    zoom: 7.4,
    areas: [
      { name: "Abu Dhabi city", ar: "مدينة أبوظبي", c: [24.4539, 54.3773] },
      { name: "Khalifa City", ar: "مدينة خليفة", c: [24.4192, 54.5781] },
      { name: "Saadiyat Island", ar: "جزيرة السعديات", c: [24.5417, 54.4339] },
      { name: "Yas Island", ar: "جزيرة ياس", c: [24.4959, 54.6037] },
      { name: "Al Ain", ar: "العين", c: [24.2075, 55.7447], region: "Al Ain" },
      { name: "Liwa", ar: "ليوا", c: [23.14, 53.78], region: "Al Dhafra" },
      { name: "Madinat Zayed", ar: "مدينة زايد", c: [23.652, 53.7046], region: "Al Dhafra" },
      { name: "Mirfa", ar: "المرفأ", c: [24.1, 53.48], region: "Al Dhafra" },
      { name: "Ruwais", ar: "الرويس", c: [24.11, 52.73], region: "Al Dhafra" },
      { name: "Ghayathi", ar: "غياثي", c: [23.9, 52.8], region: "Al Dhafra" },
      { name: "Sila", ar: "السلع", c: [24.07, 51.75], region: "Al Dhafra" },
      { name: "Sir Bani Yas", ar: "صير بني ياس", c: [24.32, 52.6], region: "Al Dhafra" },
      { name: "Delma", ar: "دلما", c: [24.48, 52.31], region: "Al Dhafra" },
      { name: "Jebel Dhanna", ar: "جبل الظنة", c: [24.19, 52.6], region: "Al Dhafra" },
    ],
  },
  {
    id: "Dubai",
    ar: "دبي",
    center: [25.12, 55.25],
    zoom: 9.6,
    areas: [
      { name: "Deira", ar: "ديرة", c: [25.2711, 55.3075] },
      { name: "Bur Dubai", ar: "بر دبي", c: [25.2532, 55.2972] },
      { name: "Downtown Dubai", ar: "وسط مدينة دبي", c: [25.1972, 55.2744] },
      { name: "Jumeirah", ar: "جميرا", c: [25.2048, 55.2425] },
      { name: "Dubai Marina", ar: "دبي مارينا", c: [25.0805, 55.1403] },
      { name: "Al Barsha", ar: "البرشاء", c: [25.1121, 55.1979] },
      { name: "Al Qudra", ar: "القدرة", c: [24.8397, 55.3684] },
      { name: "Hatta", ar: "حتا", c: [24.7965, 56.1166] },
    ],
  },
  {
    id: "Sharjah",
    ar: "الشارقة",
    center: [25.3, 55.65],
    zoom: 9,
    areas: [
      { name: "Sharjah city", ar: "مدينة الشارقة", c: [25.3463, 55.4209] },
      { name: "Al Dhaid", ar: "الذيد", c: [25.2876, 55.8823] },
      { name: "Mleiha", ar: "مليحة", c: [25.1253, 55.8836] },
      { name: "Khor Fakkan", ar: "خورفكان", c: [25.3392, 56.3566] },
      { name: "Kalba", ar: "كلباء", c: [25.0521, 56.3553] },
      { name: "Dibba Al Hisn", ar: "دبا الحصن", c: [25.6181, 56.2722] },
    ],
  },
  {
    id: "Ajman",
    ar: "عجمان",
    center: [25.4, 55.5],
    zoom: 11,
    areas: [
      { name: "Ajman city", ar: "مدينة عجمان", c: [25.4052, 55.5136] },
      { name: "Al Manama", ar: "المنامة", c: [25.3278, 56.0003] },
      { name: "Masfout", ar: "مصفوت", c: [24.8122, 56.1006] },
    ],
  },
  {
    id: "Umm Al Quwain",
    ar: "أم القيوين",
    center: [25.5, 55.65],
    zoom: 10.4,
    areas: [
      { name: "Umm Al Quwain city", ar: "مدينة أم القيوين", c: [25.5647, 55.5552] },
      { name: "Falaj Al Mualla", ar: "فلج المعلا", c: [25.3747, 55.8392] },
    ],
  },
  {
    id: "Ras Al Khaimah",
    ar: "رأس الخيمة",
    center: [25.65, 56.0],
    zoom: 9.6,
    areas: [
      { name: "Ras Al Khaimah city", ar: "مدينة رأس الخيمة", c: [25.7895, 55.9432] },
      { name: "Al Jazirah Al Hamra", ar: "الجزيرة الحمراء", c: [25.7128, 55.8007] },
      { name: "Al Marjan Island", ar: "جزيرة المرجان", c: [25.6767, 55.7433] },
      { name: "Jebel Jais", ar: "جبل جيس", c: [25.9547, 56.1306] },
    ],
  },
  {
    id: "Fujairah",
    ar: "الفجيرة",
    center: [25.3, 56.25],
    zoom: 9.6,
    areas: [
      { name: "Fujairah city", ar: "مدينة الفجيرة", c: [25.1288, 56.3265] },
      { name: "Dibba Al Fujairah", ar: "دبا الفجيرة", c: [25.5925, 56.2611] },
      { name: "Al Bidyah", ar: "البدية", c: [25.4386, 56.3489] },
      { name: "Masafi", ar: "مسافي", c: [25.3197, 56.1625] },
    ],
  },
];

/** The whole country, for the map's starting view. */
export const UAE_VIEW = { center: [24.35, 54.3] as [number, number], zoom: 6.3 };
/** Rough bounding box of the UAE, used to keep searches and pins in the country. [south, west, north, east] */
export const UAE_BBOX: [number, number, number, number] = [22.5, 51.4, 26.3, 56.6];

export const EMIRATE_IDS = EMIRATES.map((e) => e.id);
export const ALL_AREAS: UaeArea[] = EMIRATES.flatMap((e) => e.areas);
export const AREA_NAMES = ALL_AREAS.map((a) => a.name);

export const isEmirate = (x: unknown): x is Emirate => typeof x === "string" && (EMIRATE_IDS as string[]).includes(x);
export const emirateInfo = (id: Emirate) => EMIRATES.find((e) => e.id === id)!;
export const areaInfo = (name: string) => ALL_AREAS.find((a) => a.name === name);
export const areasOf = (id: Emirate) => emirateInfo(id).areas;
export const isAreaOf = (emirate: Emirate, area: string) => areasOf(emirate).some((a) => a.name === area);

/** The emirate an area is in. */
export function emirateOfArea(name: string): Emirate | undefined {
  return EMIRATES.find((e) => e.areas.some((a) => a.name === name))?.id;
}

export function inUae(c: [number, number]) {
  const [s, w, n, e] = UAE_BBOX;
  return c[0] >= s && c[0] <= n && c[1] >= w && c[1] <= e;
}

function km(a: [number, number], b: [number, number]) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** The closest listed area to a point, with its emirate (used to label a pin someone dropped). */
export function nearestArea(c: [number, number]): { area: UaeArea; emirate: Emirate; km: number } {
  let best = ALL_AREAS[0];
  let d = Infinity;
  for (const a of ALL_AREAS) {
    const x = km(a.c, c);
    if (x < d) {
      d = x;
      best = a;
    }
  }
  return { area: best, emirate: emirateOfArea(best.name)!, km: d };
}
