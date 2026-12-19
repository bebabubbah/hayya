// Refreshes public/data/al-dhafra-places.json with real places from two free, open sources:
//   • OpenStreetMap through the Overpass API (© OpenStreetMap contributors, ODbL 1.0)
//   • Wikidata (CC0) for well-known landmarks and hotels that OpenStreetMap is missing
// Places already in the file are kept. New places are added only when they have a name and are not a
// duplicate (same name, or the same kind within 300 m). Run: node scripts/refresh-al-dhafra-places.mjs
import fs from "node:fs";

const FILE = new URL("../public/data/al-dhafra-places.json", import.meta.url);
const BOX = { s: 22.6, w: 51.5, n: 24.6, e: 54.2 };
const UA = "hayya-app-data-refresh/1.0";

const TOWNS = [
  ["Liwa", 23.14, 53.78],
  ["Madinat Zayed", 23.652, 53.7046],
  ["Mirfa", 24.1, 53.48],
  ["Ruwais", 24.11, 52.73],
  ["Ghayathi", 23.9, 52.8],
  ["Sila", 24.07, 51.75],
  ["Sir Bani Yas", 24.32, 52.6],
  ["Delma", 24.48, 52.31],
  ["Jebel Dhanna", 24.19, 52.6],
];

const km = (a, b, c, d) => {
  const r = Math.PI / 180;
  const x = (d - b) * r * Math.cos(((a + c) / 2) * r);
  const y = (c - a) * r;
  return Math.hypot(x, y) * 6371;
};
const nearestTown = (lat, lon) => TOWNS.reduce((best, t) => (km(lat, lon, t[1], t[2]) < km(lat, lon, best[1], best[2]) ? t : best))[0];

// Tag → app kind. Anything not listed is left out.
function kindOf(t) {
  const a = t.amenity, s = t.shop, tr = t.tourism, l = t.leisure, h = t.historic, n = t.natural;
  if (a === "cafe" || a === "ice_cream") return ["cafe", a];
  if (a === "restaurant" || a === "fast_food" || a === "food_court" || s === "bakery" || s === "confectionery" || s === "pastry") return ["food", t.cuisine?.split(";")[0] || a || s];
  if (["supermarket", "convenience", "greengrocer", "butcher", "seafood", "dates", "farm"].includes(s) || a === "marketplace") return ["grocery", s || a];
  if (s && !["alcohol", "vacant", "e-cigarette", "tobacco", "pet"].includes(s)) return ["shop", s];
  if (a === "fuel") return ["fuel", "fuel"];
  if (["hospital", "clinic", "pharmacy", "doctors", "dentist"].includes(a)) return ["health", a];
  if (a === "place_of_worship") return [t.religion === "muslim" || !t.religion ? "mosque" : "worship", "place_of_worship"];
  if (["bank", "post_office", "community_centre", "library", "townhall"].includes(a)) return ["service", a];
  if (["cinema", "theatre", "arts_centre"].includes(a)) return ["sight", a];
  if (["park", "garden", "playground"].includes(l) || tr === "picnic_site") return ["park", l || tr];
  if (n === "beach" || l === "beach_resort") return ["beach", n || l];
  // Caravan sites, hostels and chalets here are mostly work camps or private homes, so they are left out.
  if (["hotel", "guest_house", "camp_site", "resort"].includes(tr) && !/accom|camp\b|catering|room \d/i.test(t.name ?? "")) return ["stay", tr];
  if (["attraction", "viewpoint", "museum", "theme_park", "zoo", "gallery"].includes(tr)) return ["sight", tr];
  if (["marina", "nature_reserve", "sports_centre", "stadium", "water_park", "golf_course"].includes(l)) return ["sight", l];
  if (h && h !== "memorial" && h !== "yes") return ["sight", h];
  if (n === "peak" || n === "dune") return ["sight", n];
  if (t.place === "farm" || ["farmyard", "orchard"].includes(t.landuse)) return ["grocery", "farm"];
  return null;
}

// Names that are codes or private labels, not places people would visit.
const junk = (name) => /^[A-Z]{1,3}[- ]?\d+$/i.test(name) || /^(masjed|mosque|prayer room) ?\d+$/i.test(name) || ["passing", "منزل", "infinity"].includes(name.trim().toLowerCase());

// The app's own curated places (src/data/places.ts): a new place this close to one of them is the same spot.
// Same spot = close by and sharing a distinctive word of the name ("Dalma Museum" / "Delma Museum"), or the
// very same words ("Dalma Island" / "Delma Island"). Town names and generic words don't count as distinctive.
const STOP = new Set(["the", "and", "of", "al", "by", "island", "beach", "park", "public", "area", "town", "centre", "center", "hotel", "resort", "spa", "mall", "club"]);
const TOWNS_W = new Set(["liwa", "dalma", "ruwais", "mirfa", "sila", "ghayathi", "dhafra", "aldhafra", "dhanna", "dhannah", "zayed", "madinat", "bani", "yas", "sir", "jebel"]);
const words = (n) => (n || "").toLowerCase().replace(/delma/g, "dalma").replace(/mezair'?a'?h?/g, "mezairaa").split(/[^a-z0-9\u0600-\u06ff]+/).filter((w) => w.length > 2 && !STOP.has(w));
const sameName = (a, b) => {
  const wa = words(a), wb = words(b);
  if (wa.length && wa.join(" ") === wb.join(" ")) return true;
  const da = wa.filter((w) => !TOWNS_W.has(w));
  return da.some((w) => wb.includes(w));
};
const curated = [...fs.readFileSync(new URL("../src/data/places.ts", import.meta.url), "utf8").matchAll(/name: "([^"]+)",\s+category: "[^"]+",\s+area: "[^"]+",\s+coords: \[([\d.]+), ([\d.]+)\]/g)].map((m) => [m[1], +m[2], +m[3]]);
const nearCurated = (lat, lon, n) => curated.some(([cn, a, b]) => km(lat, lon, a, b) < 10 && sameName(cn, n));

async function overpass() {
  const b = `${BOX.s},${BOX.w},${BOX.n},${BOX.e}`;
  const q = `[out:json][timeout:180];(
    nwr["amenity"~"^(restaurant|fast_food|cafe|ice_cream|food_court|marketplace|place_of_worship|pharmacy|hospital|clinic|doctors|dentist|fuel|bank|post_office|library|community_centre|arts_centre|cinema|theatre|townhall)$"](${b});
    nwr["shop"](${b});
    nwr["tourism"~"^(hotel|guest_house|camp_site|caravan_site|hostel|chalet|resort|attraction|viewpoint|museum|theme_park|zoo|gallery|picnic_site)$"](${b});
    nwr["leisure"~"^(park|garden|playground|marina|nature_reserve|sports_centre|stadium|water_park|golf_course|beach_resort)$"](${b});
    nwr["historic"](${b});
    nwr["natural"~"^(beach|peak|dune)$"]["name"](${b});
    nwr["place"="farm"]["name"](${b});
    nwr["landuse"~"^(farmyard|orchard)$"]["name"](${b});
  );out center tags;`;
  // The public servers are sometimes busy: try each a few times before giving up.
  for (let i = 0; i < 6; i++) {
    const url = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"][i % 2];
    const r = await fetch(url, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) }).catch(() => null);
    // A busy server can answer 200 with an XML error page instead of data.
    const data = r?.ok ? await r.json().catch(() => null) : null;
    if (data?.elements?.length) return data.elements;
    console.warn(`Overpass ${r?.status ?? "network error"} from ${url}, retrying`);
    await new Promise((res) => setTimeout(res, 15000));
  }
  throw new Error("Overpass is unavailable, try again later");
}

// Wikidata: only these kinds of item, so islands, shoals and power plants stay out.
const WD_TYPES = { Q27686: "stay", Q44613: "sight", Q16970: "sight", Q839954: "sight", Q179049: "sight", Q158454: "sight", Q483110: "sight", Q33506: "sight", Q570116: "sight" };
async function wikidata() {
  const types = Object.keys(WD_TYPES).map((q) => `wd:${q}`).join(" ");
  const q = `SELECT ?item ?en ?ar ?coord ?type WHERE {
    SERVICE wikibase:box { ?item wdt:P625 ?coord. bd:serviceParam wikibase:cornerSouthWest "Point(${BOX.w} ${BOX.s})"^^geo:wktLiteral. bd:serviceParam wikibase:cornerNorthEast "Point(${BOX.e} ${BOX.n})"^^geo:wktLiteral. }
    VALUES ?type { ${types} } ?item wdt:P31 ?type.
    ?item rdfs:label ?en FILTER(lang(?en)="en")
    OPTIONAL { ?item rdfs:label ?ar FILTER(lang(?ar)="ar") }
  }`;
  const r = await fetch("https://query.wikidata.org/sparql?query=" + encodeURIComponent(q), { headers: { "User-Agent": UA, Accept: "application/sparql-results+json" } });
  if (!r.ok) throw new Error(`Wikidata ${r.status}`);
  return (await r.json()).results.bindings;
}

const snap = JSON.parse(fs.readFileSync(FILE, "utf8"));
const places = snap.places;
const norm = (s) => (s || "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "");
const names = new Set(places.map((p) => norm(p.n)).filter(Boolean));
const dup = (k, lat, lon, n) => (n && names.has(norm(n))) || nearCurated(lat, lon, n) || places.some((p) => p.k === k && km(lat, lon, p.lat, p.lon) < 5 && sameName(p.n, n)) || places.some((p) => p.k === k && km(lat, lon, p.lat, p.lon) < 0.3 && (!p.n || !n || norm(p.n) === norm(n)));
const ids = new Set(places.map((p) => p.id));
const added = {};

for (const el of await overpass()) {
  const id = el.type[0] + el.id;
  const t = el.tags ?? {};
  const name = t["name:en"] || t.name || "";
  if (ids.has(id) || !name || junk(name)) continue;
  const kind = kindOf(t);
  if (!kind) continue;
  const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
  if (lat == null || dup(kind[0], lat, lon, name)) continue;
  const p = { id, k: kind[0], n: name, lat: +lat.toFixed(5), lon: +lon.toFixed(5), t: nearestTown(lat, lon), s: kind[1] };
  const ar = t["name:ar"] || (/[\u0600-\u06ff]/.test(t.name ?? "") ? t.name : "");
  if (ar && ar !== name) p.a = ar;
  if (t.opening_hours) p.h = t.opening_hours;
  if (t.website) p.w = t.website;
  places.push(p);
  ids.add(id);
  names.add(norm(name));
  added[p.k] = (added[p.k] ?? 0) + 1;
}

for (const r of await wikidata()) {
  const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.coord.value);
  if (!m) continue;
  const lon = +m[1], lat = +m[2];
  const k = WD_TYPES[r.type.value.split("/").pop()];
  const name = r.en.value;
  const id = "q" + r.item.value.split("/Q").pop();
  if (ids.has(id) || junk(name) || dup(k, lat, lon, name)) continue;
  const p = { id, k, n: name, lat: +lat.toFixed(5), lon: +lon.toFixed(5), t: nearestTown(lat, lon) };
  if (r.ar?.value && r.ar.value !== name) p.a = r.ar.value;
  places.push(p);
  ids.add(id);
  names.add(norm(name));
  added[k] = (added[k] ?? 0) + 1;
}

snap.source = "© OpenStreetMap contributors, ODbL 1.0; Wikidata, CC0";
snap.fetched = new Date().toISOString().slice(0, 19) + "Z";
fs.writeFileSync(FILE, JSON.stringify(snap));
console.log("added", added, "total", places.length);
