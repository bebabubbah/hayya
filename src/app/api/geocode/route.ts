import type { NextRequest } from "next/server";
import { handle, HttpError, json, rateLimit } from "@/lib/server/auth";
import { UAE_BBOX } from "@/data/uae";

// Place and address search inside the UAE, through OpenStreetMap's free Nominatim service.
// Proxied so every request carries an identifying User-Agent (their usage policy), results are cached,
// and each visitor is limited to a gentle rate. Nothing about the person searching is sent on.

const cache = new Map<string, { at: number; data: unknown }>();
let last = 0;

export const GET = handle(async (req: NextRequest) => {
  const query = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  const lang = req.nextUrl.searchParams.get("lang") === "ar" ? "ar" : "en";
  if (query.length < 3) throw new HttpError(400, "Type at least 3 characters.");
  rateLimit(req, "geocode", 20);
  const key = `${lang}:${query.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 24 * 3600e3) return json(hit.data);
  // Nominatim asks for at most one request per second from an application
  const wait = 1100 - (Date.now() - last);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
  const [s, w, n, e] = UAE_BBOX;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=ae&bounded=1&viewbox=${w},${n},${e},${s}&accept-language=${lang}&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "User-Agent": "Hayya community app (prototype)", Accept: "application/json" }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res || !res.ok) throw new HttpError(502, "Search isn't available right now. Move the map and drop the pin instead.");
  const raw = (await res.json()) as { display_name: string; lat: string; lon: string; type: string; name?: string }[];
  const data = { results: raw.map((r) => ({ name: r.name || r.display_name.split(",")[0], label: r.display_name, lat: Number(r.lat), lon: Number(r.lon), type: r.type })) };
  cache.set(key, { at: Date.now(), data });
  if (cache.size > 2000) cache.clear();
  return json(data);
});
