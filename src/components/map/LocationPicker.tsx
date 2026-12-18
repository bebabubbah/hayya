"use client";

import dynamic from "next/dynamic";
import { useMemo, useState, type FormEvent } from "react";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import { ALL_AREAS, EMIRATES, inUae, nearestArea, UAE_VIEW } from "@/data/uae";
import { api } from "@/lib/platform";
import { normalise } from "@/lib/moderation";
import type { LatLng } from "@/lib/types";
import { cx } from "@/lib/format";
import { tx, useT } from "@/lib/i18n";

const Map3D = dynamic(() => import("./Map3D"), { ssr: false, loading: () => <div className="h-full w-full skeleton" /> });

type GeoStatus = "idle" | "asking" | "denied" | "unavailable" | "outside" | "unsupported";

interface Result {
  name: string;
  label: string;
  lat: number;
  lon: number;
}

/**
 * Choose a precise location in two ways: the device's current location (asked for once, only when the button is
 * pressed, never tracked), or by searching for a place or address and moving the pin. The pin can always be
 * dragged, and the chosen point is shown in words before anything is saved.
 */
export function LocationPicker({
  value,
  onChange,
  why,
  error,
  className,
  mapClass = "h-[280px] sm:h-[320px]",
  start,
}: {
  value: LatLng | null;
  onChange: (c: LatLng | null) => void;
  /** One line explaining why the location is needed. */
  why: string;
  error?: string;
  className?: string;
  mapClass?: string;
  /** Where the map starts when nothing is chosen (e.g. the chosen emirate). */
  start?: { center: LatLng; zoom: number };
}) {
  const { isAr, lang } = useT();
  const [geo, setGeo] = useState<GeoStatus>("idle");
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [focus, setFocus] = useState<{ key: string; to: LatLng; zoom?: number } | null>(null);

  const pick = (c: LatLng, zoom = 16) => {
    onChange([Math.round(c[0] * 1e6) / 1e6, Math.round(c[1] * 1e6) / 1e6]);
    setFocus({ key: `${c[0]},${c[1]},${Date.now()}`, to: c, zoom });
  };

  const useMine = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return setGeo("unsupported");
    setGeo("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const c: LatLng = [p.coords.latitude, p.coords.longitude];
        if (!inUae(c)) return setGeo("outside");
        setGeo("idle");
        setAccuracy(Math.round(p.coords.accuracy));
        pick(c, 16.5);
      },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  };

  // Instant matches from Hayya's own list of emirates and areas; the full search runs on Enter.
  const local = useMemo(() => {
    const w = normalise(query.trim());
    if (w.length < 2) return [];
    const em = EMIRATES.filter((e) => normalise(`${e.id} ${e.ar}`).includes(w)).map((e) => ({ name: isAr ? e.ar : e.id, label: tx("Emirate"), lat: e.center[0], lon: e.center[1], zoom: e.zoom }));
    const ar = ALL_AREAS.filter((a) => normalise(`${a.name} ${a.ar}`).includes(w)).map((a) => ({ name: isAr ? a.ar : a.name, label: tx(nearestArea(a.c).emirate), lat: a.c[0], lon: a.c[1], zoom: 13 }));
    return [...em, ...ar].slice(0, 5);
  }, [query, isAr]);

  const search = async (e?: FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (q.length < 3) return setSearchError(tx("Type at least 3 characters."));
    setSearching(true);
    setSearchError("");
    try {
      const r = await api<{ results: Result[] }>(`/api/geocode?q=${encodeURIComponent(q)}&lang=${lang}`);
      setResults(r.results);
      if (!r.results.length) setSearchError(tx("Nothing found in the UAE. Try another name, or move the map and tap to drop the pin."));
    } catch (err) {
      setSearchError((err as Error).message);
    } finally {
      setSearching(false);
    }
  };

  const near = value ? nearestArea(value) : null;
  const geoMsg: Record<Exclude<GeoStatus, "idle" | "asking">, string> = {
    denied: "Location access is off for this site. Allow it in your browser settings, or search for the place instead.",
    unavailable: "Your device couldn't find your location. Search for the place instead.",
    outside: "Your location seems to be outside the UAE. Search for the place instead.",
    unsupported: "This browser can't share its location. Search for the place instead.",
  };

  return (
    <div className={cx("grid gap-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={useMine}
          disabled={geo === "asking"}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-3.5 text-[13.5px] font-semibold text-ivory transition-colors hover:bg-black disabled:opacity-60"
        >
          {geo === "asking" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          {geo === "asking" ? tx("Finding you…") : tx("Use my current location")}
        </button>
        <span className="text-[12px] leading-snug text-ink-3">{tx(why)}</span>
      </div>
      {geo !== "idle" && geo !== "asking" && <p className="rounded-xl bg-saffron-50 px-3 py-2 text-[12.5px] text-ink">{tx(geoMsg[geo])}</p>}

      <form onSubmit={search} className="relative" role="search">
        <label className="sr-only" htmlFor="loc-search">
          {tx("Search for a place or address")}
        </label>
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
        <input
          id="loc-search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setResults(null);
            setSearchError("");
          }}
          placeholder={tx("Search for a place or address")}
          className="h-11 w-full rounded-xl border border-line-strong bg-white pe-24 ps-9 text-[14px] focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100"
          autoComplete="off"
        />
        <button type="submit" className="absolute end-1.5 top-1/2 inline-flex h-8 -translate-y-1/2 items-center gap-1.5 rounded-lg bg-sand-100 px-3 text-[12.5px] font-semibold text-ink hover:bg-sand-200">
          {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          {tx("Search")}
        </button>
        {(local.length > 0 || (results && results.length > 0)) && (
          <ul className="absolute inset-x-0 top-12 z-[20] max-h-64 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-lift">
            {(results ?? []).map((r, i) => (
              <li key={`r${i}`}>
                <button
                  type="button"
                  onClick={() => {
                    pick([r.lat, r.lon]);
                    setResults(null);
                    setQuery(r.name);
                  }}
                  className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-start hover:bg-sand-50"
                >
                  <span className="text-[13.5px] font-semibold text-ink">{r.name}</span>
                  <span className="line-clamp-1 text-[12px] text-ink-3">{r.label}</span>
                </button>
              </li>
            ))}
            {!results &&
              local.map((r) => (
                <li key={`${r.name}${r.lat}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setFocus({ key: `l${Date.now()}`, to: [r.lat, r.lon], zoom: r.zoom });
                      setQuery("");
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start hover:bg-sand-50"
                  >
                    <span className="text-[13.5px] font-semibold text-ink">{r.name}</span>
                    <span className="text-[12px] text-ink-3">{r.label}</span>
                  </button>
                </li>
              ))}
            {!results && (
              <li className="px-3 pb-1.5 pt-1 text-[11.5px] text-ink-3">{tx("Press Search for streets, buildings and landmarks.")}</li>
            )}
          </ul>
        )}
      </form>
      {searchError && <p className="text-[12.5px] text-ink-2">{searchError}</p>}

      <div className={cx("relative overflow-hidden rounded-2xl border", error ? "border-red-400" : "border-line", mapClass)}>
        <Map3D
          markers={[]}
          onPick={(c) => onChange([Math.round(c[0] * 1e6) / 1e6, Math.round(c[1] * 1e6) / 1e6])}
          picked={value}
          className="h-full w-full"
          center={value ?? start?.center ?? UAE_VIEW.center}
          zoom={value ? 15 : (start?.zoom ?? UAE_VIEW.zoom)}
          focus={focus}
          start3d={false}
          label={tx("Map for choosing a location. Tap to place the pin, drag it to adjust.")}
        />
        {!value && (
          <p className="pointer-events-none absolute inset-x-3 top-3 z-[3] mx-auto w-fit rounded-lg bg-white/95 px-2.5 py-1.5 text-center text-[12px] font-semibold text-ink shadow-card">
            <MapPin className="me-1 inline h-3.5 w-3.5 text-terra-500" />
            {tx("Tap the map to drop a pin, then drag to adjust")}
          </p>
        )}
      </div>

      {value ? (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-olive-200 bg-olive-50 px-3 py-2.5" aria-live="polite">
          <p className="text-[13px] leading-snug text-ink">
            <MapPin className="me-1 inline h-4 w-4 text-olive-600" />
            <span className="font-semibold">{tx("Selected location")}</span>
            {near && near.km < 40 ? ` · ${tx("near {v0}, {v1}", { v0: isAr ? near.area.ar : near.area.name, v1: tx(near.emirate) })}` : ""}
            <br />
            <span className="text-[12px] text-ink-2" dir="ltr">
              {value[0].toFixed(5)}, {value[1].toFixed(5)}
            </span>
            {accuracy !== null && <span className="text-[12px] text-ink-3"> · {tx("accurate to about {v0} m", { v0: accuracy })}</span>}
          </p>
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setAccuracy(null);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-ink-2 hover:bg-white"
          >
            <X className="h-3.5 w-3.5" /> {tx("Clear")}
          </button>
        </div>
      ) : (
        error && <p className="text-[12px] font-medium text-red-700">{tx(error)}</p>
      )}
    </div>
  );
}
