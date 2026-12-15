"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, CalendarDays, Camera, Clock, ExternalLink, Info, List, Loader2, LocateFixed, Map as MapIcon, MapPin, Navigation, Plus, Search, Store, ThumbsUp, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { places } from "@/data/places";
import { businesses } from "@/data/businesses";
import { userById, demoAccounts } from "@/data/users";
import { DEMO_NOW, aed, cx, distanceKm, fmtKm, fmtRange, timeAgoIn } from "@/lib/format";
import { normalise } from "@/lib/moderation";
import { Photo } from "@/components/ui/Photo";
import { Chip } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { DemoTag, ProvenanceTag, StatusPill, TrustBadge } from "@/components/ui/trust";
import { SaveButton } from "@/components/cards/SaveButton";
import { placeCategoryLabel } from "@/components/cards/cards";
import { toast } from "@/components/ui/Toast";
import { directionsUrl, useMyRegistration } from "@/components/events/hooks";
import { useT, type Key, tx } from "@/lib/i18n";
import { BizLogo, PlaceArt } from "@/components/ui/Art";
import { directionsLink, kindMeta, kindOrder, osmLink, osmName, osmSubtype, useHere, useLocation, useOsmPlaces, type OsmKind } from "@/lib/nearby";
import { businessFilters, eventFilters, filterDefs, iconSvg, markerStyle, placeFilters, type FilterKey, type MapItem } from "./mapItems";
import type { MapMarker } from "./LeafletMap";
import { SightingForm } from "./SightingForm";

const LeafletMap = dynamic(() => import("./LeafletMap"), { ssr: false, loading: () => <div className="h-full w-full skeleton" /> });

/** Everyday kinds shown by default; the rest (mosques, fuel, health…) are one tap away. */
const defaultOsm: OsmKind[] = ["cafe", "food", "grocery", "beach", "park", "sight", "shop", "stay"];
const osmKinds = kindOrder.filter((k) => k !== "worship");
const LIST_MAX = 120;

const allDefault = (): Set<FilterKey> => new Set<FilterKey>([...filterDefs.map((f) => f.key), ...defaultOsm.map((k) => `osm-${k}` as const)]);

export function MapView() {
  const params = useSearchParams();
  const router = useRouter();
  const { t, lang } = useT();
  const events = useHayya((s) => s.events);
  const sightings = useHayya((s) => s.sightings);
  const osm = useOsmPlaces();
  const { here, live, status } = useHere();
  const pos = useLocation((s) => s.pos);
  const accuracy = useLocation((s) => s.accuracy);
  const me = useMemo(() => (pos ? { pos, accuracy } : null), [pos, accuracy]);
  const meKey = pos ? `${pos[0]},${pos[1]}` : "";
  const startLoc = useLocation((s) => s.start);
  const [active, setActive] = useState<Set<FilterKey>>(allDefault);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [mobileList, setMobileList] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [fitKey, setFitKey] = useState("init");
  const [wantFocus, setWantFocus] = useState(false);
  const [focus, setFocus] = useState<{ key: string; to: [number, number]; zoom?: number } | null>(null);
  const fitSeq = useRef(0);

  // Deep links: ?place= ?event= ?sighting= ?business= ?osm= ?filter= ?layer= ?submit=1 ?near=1 ?q=
  const paramKey = params.toString();
  const [seenParams, setSeenParams] = useState<string | null>(null);
  if (paramKey !== seenParams) {
    setSeenParams(paramKey);
    const id = params.get("place") ?? params.get("event") ?? params.get("sighting") ?? params.get("business") ?? params.get("osm");
    if (id) setSelected(id);
    const f = params.get("filter") ?? (params.get("layer") === "sightings" ? "sightings" : null);
    if (f && filterDefs.some((d) => d.key === f)) {
      setActive(new Set([f as FilterKey]));
      setFitKey(`f-${f}`);
    }
    if (params.get("submit") === "1") setFormOpen(true);
    if (params.get("q")) setQ(params.get("q")!);
    if (params.get("near") === "1") {
      if (pos) setFocus({ key: `near-${paramKey}`, to: pos, zoom: 13 });
      else setWantFocus(true);
    }
  }

  // When the first live fix arrives after "Near me", fly there once.
  const [seenMe, setSeenMe] = useState("");
  if (meKey !== seenMe) {
    setSeenMe(meKey);
    if (pos && wantFocus) {
      setWantFocus(false);
      setFocus({ key: `me-${meKey}`, to: pos, zoom: 13 });
    }
  }

  const nearMe = () => {
    startLoc();
    if (pos) setFocus({ key: `me-${Date.now()}`, to: pos, zoom: 13 });
    else setWantFocus(true);
  };
  // ?near=1 (from the home page) also asks for the live location.
  const nearParam = params.get("near") === "1";
  useEffect(() => {
    if (nearParam) startLoc();
  }, [nearParam, startLoc]);

  const items: MapItem[] = useMemo(() => {
    const list: MapItem[] = [];
    places.forEach((p) => list.push({ id: p.id, kind: "place", ref: p, coords: p.coords, filters: placeFilters(p), title: tx(p.name) }));
    events
      // online-only events have no place to show
      .filter((e) => e.status === "Published" && new Date(e.end) >= DEMO_NOW && e.format !== "Online")
      .forEach((e) => list.push({ id: e.id, kind: "event", ref: e, coords: e.coords, filters: eventFilters(e), title: tx(e.title) }));
    businesses
      .filter((b) => !places.some((p) => p.businessId === b.id))
      .forEach((b) => list.push({ id: b.id, kind: "business", ref: b, coords: b.coords, filters: businessFilters(b), title: tx(b.name) }));
    sightings
      .filter((s) => s.status === "Approved" || (s.status === "Pending review" && s.submittedBy === demoAccounts.member.userId))
      .forEach((s) => list.push({ id: s.id, kind: "sighting", ref: s, coords: s.coords, filters: ["sightings"], title: tx(s.title) }));
    (osm ?? []).forEach((p) =>
      list.push({ id: p.id, kind: "osm", ref: p, coords: [p.lat, p.lon], filters: [p.k === "worship" ? "osm-mosque" : `osm-${p.k}`], title: osmName(p, lang, t(`one.${p.k}` as Key)) }),
    );
    return list;
  }, [events, sightings, osm, lang, t]);

  const dist = useMemo(() => new Map(items.map((i) => [i.id, distanceKm(here, i.coords)])), [items, here]);

  const visible = useMemo(() => {
    const words = normalise(q.trim()).split(" ").filter(Boolean);
    return items
      .filter((i) => i.filters.some((f) => active.has(f)))
      .filter((i) => {
        if (!words.length) return true;
        const extra = i.kind === "osm" ? `${i.ref.n} ${i.ref.a ?? ""} ${t(`one.${i.ref.k}` as Key)} ${i.ref.t} ${i.ref.s ?? ""}` : "area" in i.ref ? i.ref.area : "";
        const hay = normalise(`${i.title} ${tx(i.title)} ${extra}`);
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => dist.get(a.id)! - dist.get(b.id)!);
  }, [items, active, q, dist, t]);

  const markers: MapMarker[] = useMemo(
    () =>
      visible.map((i) => {
        const { color, icon } = markerStyle(i);
        const pending = i.kind === "sighting" && i.ref.status === "Pending review";
        return {
          id: i.id,
          coords: i.coords,
          color,
          svg: iconSvg(icon),
          label: i.title,
          small: i.kind === "osm",
          pulse: i.kind === "sighting" && Date.parse(i.ref.submittedAt) > DEMO_NOW.getTime() - 86400e3,
          approximate: i.kind === "sighting" && i.ref.precision === "approximate",
          dashed: pending,
        };
      }),
    [visible],
  );

  const sel = items.find((i) => i.id === selected) ?? null;
  const counts = useMemo(() => {
    const c = new Map<FilterKey, number>();
    items.forEach((i) => i.filters.forEach((f) => c.set(f, (c.get(f) ?? 0) + 1)));
    return c;
  }, [items]);

  const toggle = (k: FilterKey) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const solo = (k: FilterKey) => {
    setActive(new Set([k]));
    setFitKey(`solo-${k}-${++fitSeq.current}`);
  };
  const select = (id: string) => {
    setSelected(id);
    setMobileList(false);
  };

  const chip = (key: FilterKey, label: string, color: string, Icon: React.ComponentType<{ className?: string }>) => {
    const on = active.has(key);
    return (
      <button
        key={key}
        type="button"
        aria-pressed={on}
        onClick={() => toggle(key)}
        onDoubleClick={() => solo(key)}
        className={cx("inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-semibold transition-all", on ? "border-transparent text-white" : "border-line bg-white text-ink-3")}
        style={on ? { background: color } : undefined}
      >
        <Icon className="h-3.5 w-3.5" />
        {label}
        <span className={on ? "text-white/75" : "text-ink-3"}>{counts.get(key) ?? 0}</span>
      </button>
    );
  };

  return (
    <div className="relative flex h-[calc(100dvh-64px-49px-68px)] flex-col lg:h-[calc(100dvh-64px)] lg:flex-row">
      {/* ── Side panel (desktop) / list sheet (mobile) ── */}
      <aside className={cx("z-[600] flex-col border-line bg-ivory lg:flex lg:w-[380px] lg:border-e", mobileList ? "absolute inset-0 flex" : "hidden")}>
        <div className="border-b border-line p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-semibold">{t("nav.map")}</h1>
              <p className="text-[13px] text-ink-2">{t("map.count", { n: visible.length, total: items.length })}</p>
            </div>
            <Button size="sm" onClick={() => setFormOpen(true)} icon={<Plus className="h-4 w-4" />}>
              {t("map.addSighting")}
            </Button>
          </div>
          <label className="relative mt-3 block">
            <span className="sr-only">{t("map.search")}</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("map.search")} className="h-10 w-full rounded-xl border border-line bg-white ps-9 pe-3 text-sm focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100" />
          </label>
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={t("map.layers")}>
            {filterDefs.map((f) => chip(f.key, t(f.label), f.color, f.icon))}
          </div>
          <p className="mb-1.5 mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">{t("map.everyday")}</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("map.everyday")}>
            {osm === null ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-3">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("home.loadingPlaces")}
              </span>
            ) : (
              osmKinds.map((k) => chip(`osm-${k}`, t(kindMeta[k].key), kindMeta[k].color, kindMeta[k].icon))
            )}
          </div>
          <div className="mt-2 flex gap-3 text-[12px] font-semibold">
            <button type="button" className="text-terra-600" onClick={() => setActive(new Set<FilterKey>([...filterDefs.map((f) => f.key), ...osmKinds.map((k) => `osm-${k}` as const)]))}>
              {t("map.showAll")}
            </button>
            <button type="button" className="text-ink-3" onClick={() => setActive(new Set())}>
              {t("map.clear")}
            </button>
            <span className="ms-auto hidden font-medium text-ink-3 lg:inline">{t("map.soloHint")}</span>
          </div>
        </div>
        <p className="border-b border-line px-4 py-2 text-[12px] text-ink-3">{live ? t("map.sortedLive") : t("map.sortedDemo")}</p>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
          {visible.length === 0 && <li className="p-6 text-center text-sm text-ink-2">{t("map.none")}</li>}
          {visible.slice(0, LIST_MAX).map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => select(i.id)} className={cx("flex w-full items-center gap-3 rounded-xl p-2 text-start transition-colors", selected === i.id ? "bg-white shadow-card" : "hover:bg-sand-50")}>
                <ListThumb item={i} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-ink">
                    <bdi>{tx(i.title)}</bdi>
                  </p>
                  <p className="truncate text-[12px] text-ink-2">
                    <ListSubtitle item={i} />
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-semibold tabular-nums text-ink-3" dir="ltr">
                  {fmtKm(dist.get(i.id)!)}
                </span>
              </button>
            </li>
          ))}
          {visible.length > LIST_MAX && <li className="px-3 py-3 text-center text-[12px] text-ink-3">{t("map.listCap", { n: LIST_MAX, total: visible.length })}</li>}
        </ul>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="border-t border-line px-4 py-2 text-[11px] text-ink-3 hover:text-ink-2">
          {t("home.osmCredit")}
        </a>
      </aside>

      {/* ── Map ── */}
      <div className="relative min-h-0 flex-1">
        <LeafletMap markers={markers} selectedId={selected} onSelect={select} className="h-full w-full" fitKey={fitKey} me={me} focus={focus} />

        {/* Near me */}
        <button
          type="button"
          onClick={nearMe}
          aria-label={t("home.nearMe")}
          className={cx(
            "absolute end-3 top-14 z-[500] inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[13px] font-semibold shadow-lift transition-colors hover:bg-sand-50 lg:top-4",
            live ? "text-blue-600" : "text-ink",
          )}
        >
          {status === "asking" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          <span className="hidden sm:inline">{t("home.nearMe")}</span>
        </button>
        {(status === "denied" || status === "unavailable" || status === "unsupported") && (
          <p className="absolute inset-x-3 top-[6.5rem] z-[500] mx-auto max-w-sm rounded-xl bg-white/95 px-3 py-2 text-center text-[12px] text-ink-2 shadow-card lg:top-16">
            {t(status === "denied" ? "home.denied" : status === "unavailable" ? "home.unavailable" : "home.unsupported")}
          </p>
        )}

        {/* Mobile: filter chips + list toggle */}
        <div className="no-scrollbar absolute inset-x-0 top-2 z-[500] flex gap-1.5 overflow-x-auto px-3 lg:hidden">
          {filterDefs.map((f) => (
            <Chip key={f.key} active={active.has(f.key)} onClick={() => toggle(f.key)} className={cx("h-8 shrink-0 shadow-card", !active.has(f.key) && "bg-white/95")}>
              {t(f.label)}
            </Chip>
          ))}
          {osmKinds.map((k) => (
            <Chip key={k} active={active.has(`osm-${k}`)} onClick={() => toggle(`osm-${k}`)} className={cx("h-8 shrink-0 shadow-card", !active.has(`osm-${k}`) && "bg-white/95")}>
              {t(kindMeta[k].key)}
            </Chip>
          ))}
        </div>
        <div className="absolute bottom-4 left-1/2 z-[500] flex -translate-x-1/2 gap-2 lg:hidden">
          <Button variant="dark" size="sm" onClick={() => setMobileList(true)} icon={<List className="h-4 w-4" />}>
            {t("map.list")}
          </Button>
          <Button size="sm" onClick={() => setFormOpen(true)} icon={<Camera className="h-4 w-4" />}>
            {t("map.addSighting")}
          </Button>
        </div>
        {mobileList && (
          <Button variant="dark" size="sm" className="fixed bottom-24 left-1/2 z-[700] -translate-x-1/2 lg:hidden" onClick={() => setMobileList(false)} icon={<MapIcon className="h-4 w-4" />}>
            {t("map.map")}
          </Button>
        )}

        {/* Trust legend (collapsed by default) */}
        <details className="absolute bottom-4 start-4 z-[500] hidden max-w-[270px] rounded-2xl border border-line bg-white/95 text-[12px] shadow-card backdrop-blur lg:block">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 font-bold">
            <Info className="h-3.5 w-3.5" /> {t("map.trustTitle")}
          </summary>
          <ul className="space-y-1 px-3 pb-3 text-ink-2">
            <li>
              <b className="text-ink">{t("map.trustSubmitted")}</b> · {t("map.trust1")}
            </li>
            <li>
              <b className="text-ink">{t("map.trustConfirmed")}</b> · {t("map.trust2")}
            </li>
            <li>
              <b className="text-ink">{t("map.trustVerified")}</b> · {t("map.trust3")}
            </li>
            <li className="pt-0.5 text-ink-3">{t("map.trust4")}</li>
          </ul>
        </details>

        {sel && (
          <DetailPanel
            item={sel}
            km={dist.get(sel.id) ?? 0}
            onClose={() => {
              setSelected(null);
              router.replace("/map", { scroll: false });
            }}
          />
        )}
      </div>

      <SightingForm open={formOpen} onClose={() => setFormOpen(false)} onSubmitted={(id) => { setActive((a) => new Set([...a, "sightings"])); setSelected(id); }} />
    </div>
  );
}

function ListThumb({ item }: { item: MapItem }) {
  if (item.kind === "osm") {
    return <PlaceArt kind={item.ref.k} className="h-12 w-12 shrink-0 rounded-lg" iconClass="h-5 w-5" />;
  }
  return (
    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand-100">
      <Photo src={item.ref.image} alt="" sizes="50px" />
    </div>
  );
}

function ListSubtitle({ item: i }: { item: MapItem }) {
  const { t, tv, lang } = useT();
  const area = (a: string) => t(`area.${a}` as Key);
  switch (i.kind) {
    case "place":
      return (
        <>
          {tv(placeCategoryLabel[i.ref.category])} · {area(i.ref.area)}
        </>
      );
    case "event":
      return (
        <>
          {t("map.event")} · <span dir="ltr">{fmtRange(i.ref.start, i.ref.end)}</span>
        </>
      );
    case "business":
      return (
        <>
          {tv(i.ref.type)} · {area(i.ref.area)}
        </>
      );
    case "sighting":
      return (
        <>
          {i.ref.status === "Pending review" ? `${tv("Pending review")} · ` : ""}
          {tv(i.ref.category)} · {timeAgoIn(i.ref.submittedAt, lang)}
        </>
      );
    case "osm":
      return (
        <>
          {t(`one.${i.ref.k}` as Key)} · {area(i.ref.t)}
        </>
      );
  }
}

function DetailPanel({ item, km, onClose }: { item: MapItem; km: number; onClose: () => void }) {
  const { t, tv, lang, isAr } = useT();
  const events = useHayya((s) => s.events);
  const confirm = useHayya((s) => s.confirmSighting);
  const osm = `https://www.openstreetmap.org/?mlat=${item.coords[0]}&mlon=${item.coords[1]}#map=15/${item.coords[0]}/${item.coords[1]}`;
  const closeBtn = (
    <button type="button" onClick={onClose} aria-label={t("common.close")} className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-card">
      <X className="h-4 w-4" />
    </button>
  );
  const shell =
    "absolute inset-x-2 bottom-2 z-[650] max-h-[70%] animate-sheet-up overflow-y-auto rounded-3xl border border-line bg-white shadow-pop lg:inset-x-auto lg:bottom-auto lg:end-4 lg:top-16 lg:max-h-[calc(100%-5rem)] lg:w-[380px]";

  if (item.kind === "osm") {
    const p = item.ref;
    const m = kindMeta[p.k];
    const other = isAr ? (p.a && p.n && p.a !== p.n ? p.n : "") : p.a && p.n ? p.a : "";
    const sub = !isAr ? osmSubtype(p) : "";
    return (
      <div className={shell}>
        <div className="relative">
          <PlaceArt kind={p.k} className="aspect-[16/9] w-full" iconClass="h-14 w-14" />
          {closeBtn}
        </div>
        <div className="p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.12em]" style={{ color: m.color }}>
            {t(`one.${p.k}` as Key)}
            {sub && ` · ${sub}`}
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold leading-tight">
            <bdi>{osmName(p, lang, t(`one.${p.k}` as Key))}</bdi>
          </h2>
          {other && (
            <p className="mt-0.5 text-[14px] text-ink-2">
              <bdi>{other}</bdi>
            </p>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2">
            <MapPin className="h-4 w-4 shrink-0 text-ink-3" />
            {t(`area.${p.t}` as Key)} · {t("place.away", { d: fmtKm(km) })}
          </p>
          {p.h && (
            <p className="mt-1 flex items-start gap-1.5 text-[13px] text-ink-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
              <span>{t("place.hours", { h: p.h })}</span>
            </p>
          )}
          {!p.n && !p.a && <p className="mt-2 text-[13px] text-ink-3">{t("place.unnamed")}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={directionsLink(item.coords)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-terra-500 px-4 text-sm font-semibold text-white hover:bg-terra-600">
              <Navigation className="h-4 w-4" /> {t("place.directions")}
            </a>
            <a href={osmLink(p)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-sand-50">
              {t("place.osm")} <ExternalLink className="h-4 w-4" />
            </a>
          </div>
          <p className="mt-3 text-[11.5px] text-ink-3">{t("place.source")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      <div className="relative aspect-[16/9] bg-sand-100">
        <Photo src={item.ref.image} alt={tx(item.title)} sizes="380px" />
        {closeBtn}
        <div className="absolute start-3 top-3 flex flex-wrap gap-1">
          {item.kind === "place" && <ProvenanceTag provenance={item.ref.provenance} approximate={item.ref.approximate} />}
          {item.kind === "sighting" && (item.ref.status === "Pending review" ? <StatusPill status="Pending review" className="bg-white" /> : <TrustBadge trust={item.ref.trust} className="bg-white/95" />)}
          {item.kind === "business" && <DemoTag pill label="Demo business · approx. pin" />}
          {item.kind === "event" && <DemoTag pill label="Demo event" />}
        </div>
        {item.kind === "business" && <BizLogo business={item.ref} className="absolute -bottom-6 start-4 h-14 w-14 text-[19px] shadow-card" />}
      </div>
      <div className={cx("p-4", item.kind === "business" && "pt-8")}>
        <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-terra-600">
          {item.kind === "place" ? tv(placeCategoryLabel[item.ref.category]) : item.kind === "event" ? tv(item.ref.category) : item.kind === "business" ? tv(item.ref.type) : `${t("map.sighting")} · ${tv(item.ref.category)}`}
        </p>
        <h2 className="mt-1 font-display text-xl font-semibold leading-tight">
          <bdi>{tx(item.title)}</bdi>
        </h2>

        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2">
          <MapPin className="h-4 w-4 shrink-0 text-ink-3" />
          {t(`area.${item.ref.area}` as Key)} · {t("place.away", { d: fmtKm(km) })}
          {item.kind === "sighting" && item.ref.precision === "approximate" && ` · ${t("map.blurred")}`}
        </p>

        {item.kind === "event" && (
          <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            <CalendarDays className="h-4 w-4 text-ink-3" /> <span dir="ltr">{fmtRange(item.ref.start, item.ref.end)}</span> · {item.ref.price ? aed(item.ref.price) : t("map.free")}
          </p>
        )}
        {item.kind === "place" && (item.ref.hours || item.ref.bestTime) && (
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-2">
            <Clock className="h-4 w-4 text-ink-3" /> <bdi>{tx(item.ref.hours ?? item.ref.bestTime)}</bdi>
          </p>
        )}

        <p className="user-text mt-3 text-[14px] leading-relaxed text-ink-2">
          {tx(item.kind === "place" ? item.ref.description : item.kind === "event" ? item.ref.summary : item.kind === "business" ? item.ref.story : item.ref.description)}
        </p>

        {item.kind === "sighting" && (
          <div className="mt-3 rounded-xl bg-paper p-3 text-[12.5px] text-ink-2">
            {t("map.sharedBy", { name: userById(item.ref.submittedBy)?.name ?? t("map.aMember"), when: timeAgoIn(item.ref.submittedAt, lang) })}
            <br />
            {item.ref.status === "Pending review" ? t("map.onlyYou") : t("map.confirmedBy", { n: item.ref.confirmations })}
          </div>
        )}

        {item.kind === "place" && <PlaceEvents events={events.filter((e) => e.placeId === item.id && e.status === "Published" && new Date(e.end) >= DEMO_NOW)} />}

        <div className="mt-4 flex flex-wrap gap-2">
          {item.kind === "event" && (
            <>
              <LinkButton href={`/events/${item.id}`} iconRight={<ArrowRight className="h-4 w-4" />}>
                {t("map.viewDetails")}
              </LinkButton>
              <SaveButton kind="events" id={item.id} label={tx(item.title)} variant="inline" />
              <EventMapActions eventId={item.id} coords={item.coords} />
            </>
          )}
          {item.kind === "place" && (
            <>
              {item.ref.businessId ? (
                <LinkButton href={`/market/store/${item.ref.businessId}`} icon={<Store className="h-4 w-4" />}>
                  {t("map.storefront")}
                </LinkButton>
              ) : (
                <>
                  <a href={directionsLink(item.coords)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-terra-500 px-4 text-sm font-semibold text-white hover:bg-terra-600">
                    <Navigation className="h-4 w-4" /> {t("place.directions")}
                  </a>
                  <a href={osm} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-sand-50">
                    {t("place.osm")} <ExternalLink className="h-4 w-4" />
                  </a>
                </>
              )}
              <SaveButton kind="places" id={item.id} label={tx(item.title)} variant="inline" />
            </>
          )}
          {item.kind === "business" && (
            <>
              <LinkButton href={`/market/store/${item.id}`} icon={<Store className="h-4 w-4" />}>
                {t("map.storefront")}
              </LinkButton>
              <SaveButton kind="businesses" id={item.id} label={tx(item.title)} variant="inline" />
            </>
          )}
          {item.kind === "sighting" && item.ref.status === "Approved" && (
            <Button
              variant={item.ref.confirmedByMe ? "secondary" : "olive"}
              disabled={item.ref.confirmedByMe}
              onClick={() => {
                confirm(item.id);
                toast(t("map.thanksConfirm"), t("map.thanksConfirmBody"));
              }}
              icon={item.ref.confirmedByMe ? <BadgeCheck className="h-4 w-4" /> : <ThumbsUp className="h-4 w-4" />}
            >
              {item.ref.confirmedByMe ? t("map.youConfirmed") : t("map.sawToo")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function PlaceEvents({ events }: { events: import("@/lib/types").HayyaEvent[] }) {
  const { t } = useT();
  if (!events.length) return null;
  return (
    <div className="mt-4">
      <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-ink-3">{t("map.upcomingHere")}</p>
      <ul className="space-y-1.5">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/events/${e.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-[13px] hover:bg-sand-50">
              <span className="font-semibold">
                <bdi>{tx(e.title)}</bdi>
              </span>
              <span className="text-ink-3" dir="ltr">
                {fmtRange(e.start, e.end).split(" · ")[0]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EventMapActions({ eventId, coords }: { eventId: string; coords: [number, number] }) {
  const reg = useMyRegistration(eventId);
  const ev = useHayya((s) => s.events.find((e) => e.id === eventId));
  const toggle = useHayya((s) => s.toggleRsvp);
  if (!ev) return null;
  const full = ev.registered >= ev.capacity;
  return (
    <>
      <Button
        variant={reg ? "secondary" : "dark"}
        disabled={!reg && full && !ev.waitlist}
        onClick={() => {
          const now = toggle(eventId);
          toast(now ? tx("RSVP saved") : tx("RSVP cancelled"), undefined, now ? "success" : "info");
        }}
      >
        {reg ? (reg.status === "Waitlist" ? tx("On the waiting list") : tx("Going ✓")) : full ? (ev.waitlist ? tx("Join the waiting list") : tx("Event full")) : tx("RSVP")}
      </Button>
      <a href={directionsUrl(coords)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-sand-50">
        <Navigation className="h-4 w-4" /> {tx("Directions")}
      </a>
    </>
  );
}
