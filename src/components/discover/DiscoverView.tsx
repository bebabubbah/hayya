"use client";

import { HomeIdeas } from "@/components/roles/OrganiserIdeas";
import { SwipeAway } from "@/components/ui/SwipeAway";
import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { isSignedIn } from "@/lib/session";
import { ArrowRight, ArrowUpRight, Handshake, Lightbulb, Loader2, LocateFixed, MapPin, Plus, Search, Sparkles, Users, HandCoins } from "lucide-react";
import { currentUserId, useHayya } from "@/store/useHayya";
import { LinkButton } from "@/components/ui/Button";
import { places } from "@/data/places";
import type { Place } from "@/lib/types";
import { DEMO_NOW, cx, distanceKm, fmtKm } from "@/lib/format";
import { normalise } from "@/lib/moderation";
import { pageClass } from "@/components/ui/primitives";
import { Photo } from "@/components/ui/Photo";
import { EventCard } from "@/components/cards/cards";
import { useT, type Key, tx } from "@/lib/i18n";
import { PlaceArt } from "@/components/ui/Art";
import { kindMeta, kindOrder, osmCoords, osmName, useHere, useLocation, useOsmPlaces, type OsmKind, type OsmPlace } from "@/lib/nearby";
import { SearchResults } from "./SmartSearch";

const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);

export function DiscoverView() {
  return (
    <>
      <Suspense fallback={null}>
        <FirstVisit />
      </Suspense>
      <Hero />
      <div className={cx(pageClass, "space-y-14 pt-10 lg:pt-14")}>
        <Suspense fallback={null}>
          <QueryResults />
        </Suspense>
        <OrganiseForRole />
        <WhatsHappening />
        <Nearby />
        <Previews />
        <OsmCredit />
      </div>
    </>
  );
}

/** Until someone signs in on this device, the home page opens the sign-in screen. */
function FirstVisit() {
  const router = useRouter();
  const params = useSearchParams();
  const plain = params.toString() === "";
  useEffect(() => {
    if (plain && !isSignedIn()) router.replace("/signin");
  }, [plain, router]);
  return null;
}

// ── Hero ─────────────────────────────────────────────────────────────

function Hero() {
  const { t, isAr } = useT();
  const role = useHayya((s) => s.role);
  const organises = role === "organiser" || role === "business";
  return (
    <section data-tour="home-hero" className="relative isolate flex min-h-[min(460px,62svh)] items-end overflow-hidden bg-[#3a2616] lg:min-h-[min(520px,58svh)]">
      <Image src="/images/dunes.jpg" alt="" fill priority sizes="100vw" className="hy-kenburns -z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1a120b]/90 via-[#1a120b]/30 to-[#1a120b]/5" aria-hidden="true" />
      <div className="mx-auto w-full max-w-[1320px] px-5 pb-8 sm:px-8 lg:px-12 lg:pb-12">
        <h1 className="animate-fade-up font-brand text-[clamp(56px,11vw,120px)] font-semibold leading-[0.85] tracking-[-0.03em] text-ivory">
          {isAr ? "حيّا" : "hayya"}
          <span className="text-terra-400">.</span>
        </h1>
        <div className="mt-6 max-w-2xl animate-fade-up [animation-delay:160ms]">
          <Suspense fallback={<HeroSearch initial="" />}>
            <HeroSearchFromParams />
          </Suspense>
          <LocationLine />
          <div className="mt-5 flex flex-wrap gap-2">
            {organises ? (
              <LinkButton href="/organise/new" size="lg" icon={<Plus className="h-4 w-4" />}>
                {tx("Organise an event")}
              </LinkButton>
            ) : (
              <LinkButton href="/events" size="lg">
                {tx("Find events")}
              </LinkButton>
            )}
            <LinkButton href="/market" size="lg" variant="secondary" className="border-white/40 bg-white/90 backdrop-blur">
              {tx("Find local makers")}
            </LinkButton>
          </div>
        </div>
      </div>
      <Link href="/credits" className="absolute bottom-2 end-3 text-[10.5px] text-ivory/55 hover:text-ivory/80">
        {t("home.photoCredit")}
      </Link>
    </section>
  );
}

function HeroSearchFromParams() {
  const params = useSearchParams();
  return <HeroSearch initial={params.get("q") ?? ""} />;
}

function HeroSearch({ initial }: { initial: string }) {
  const { t } = useT();
  const router = useRouter();
  const start = useLocation((s) => s.start);
  const status = useLocation((s) => s.status);
  const [q, setQ] = useState(initial);
  const [prev, setPrev] = useState(initial);
  if (prev !== initial) {
    setPrev(initial);
    setQ(initial);
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (v.length < 2) return;
    router.push(`/?q=${encodeURIComponent(v)}`, { scroll: false });
    scrollTo("results");
  };
  return (
    <div className="flex gap-2">
      <form onSubmit={submit} role="search" className="min-w-0 flex-1">
        <label className="relative block">
          <span className="sr-only">{t("home.searchAria")}</span>
          <Search className="pointer-events-none absolute start-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("home.search")}
            maxLength={200}
            enterKeyHint="search"
            className="h-14 w-full rounded-full border border-white/40 bg-white/95 ps-13 pe-5 text-[16px] text-ink shadow-lift backdrop-blur placeholder:text-ink-3 focus:border-white focus:outline-none focus:ring-4 focus:ring-white/30"
          />
        </label>
        <button type="submit" className="sr-only">
          {t("home.go")}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          start();
          scrollTo("nearby");
        }}
        className="inline-flex h-14 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-ivory shadow-lift transition-colors hover:bg-black focus-visible:ring-4 focus-visible:ring-white/40"
      >
        {status === "asking" ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
        <span className="hidden min-[400px]:inline">{t("home.nearMe")}</span>
        <span className="sr-only min-[400px]:hidden">{t("home.nearMe")}</span>
      </button>
    </div>
  );
}

function LocationLine() {
  const { t, num } = useT();
  const { status, far } = useHere();
  const accuracy = useLocation((s) => s.accuracy);
  const stop = useLocation((s) => s.stop);
  const msg: Partial<Record<typeof status, Key>> = { denied: "home.denied", unavailable: "home.unavailable", unsupported: "home.unsupported" };
  return (
    <div className="mt-3 min-h-[20px] px-2 text-[13px] text-ivory/80" aria-live="polite">
      {status === "off" && (
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" /> {t("home.fromDemo")}
        </span>
      )}
      {status === "asking" && <span>{t("home.locating")}</span>}
      {status === "on" && (
        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ivory">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgb(52_211_153/0.3)]" />
            {t("home.live")}
          </span>
          {accuracy !== null && <span>{t("home.accuracy", { m: num(accuracy) })}</span>}
          <button type="button" onClick={stop} className="underline underline-offset-2 hover:text-ivory">
            {t("home.stopLive")}
          </button>
        </span>
      )}
      {msg[status] && <span>{t(msg[status]!)}</span>}
      {(status === "asking" || status === "on") && <span className="mt-1 block text-[12px] text-ivory/65">{t("home.privacy")}</span>}
      {far && <span className="mt-1 block text-[12px] text-ivory/65">{t("home.far")}</span>}
    </div>
  );
}

// ── Shared: one list of nearby things (curated places + OpenStreetMap) ──

type NearItem = { id: string; href: string; name: string; kind: OsmKind; town: Place["area"]; km: number; image?: string };

/** Which everyday kind a curated Hayya place counts as. */
function curatedKind(p: Place): OsmKind {
  if (p.category === "food") return p.tags.includes("coffee") ? "cafe" : "food";
  if (p.category === "beach") return "beach";
  if (p.category === "family") return "park";
  if (p.category === "market") return "shop";
  if (p.category === "farm") return "grocery";
  return "sight";
}

function useNearItems() {
  const { lang, t } = useT();
  const osm = useOsmPlaces();
  const { here } = useHere();
  const items = useMemo(() => {
    const list: NearItem[] = places
      .filter((p) => p.category !== "venue")
      .map((p) => ({ id: p.id, href: `/map?place=${p.id}`, name: tx(p.name), kind: curatedKind(p), town: p.area, km: distanceKm(here, p.coords), image: p.image }));
    (osm ?? []).forEach((p: OsmPlace) =>
      list.push({ id: p.id, href: `/map?osm=${p.id}`, name: osmName(p, lang, t(`one.${p.k}` as Key)), kind: p.k, town: p.t, km: distanceKm(here, osmCoords(p)) }),
    );
    return list.sort((a, b) => a.km - b.km);
  }, [osm, here, lang, t]);
  return { items, loading: osm === null };
}

function NearRow({ item }: { item: NearItem }) {
  const { t } = useT();
  return (
    <Link href={item.href} className="group flex items-center gap-3.5 rounded-2xl p-2.5 transition-colors hover:bg-white">
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl">
        {item.image ? <Photo src={item.image} alt="" sizes="48px" /> : <PlaceArt kind={item.kind} className="h-full w-full" iconClass="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-ink">
          <bdi>{tx(item.name)}</bdi>
        </span>
        <span className="block truncate text-[13px] text-ink-3">
          {t(`one.${item.kind}` as Key)} · {t(`area.${item.town}` as Key)}
        </span>
      </span>
      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink-2" dir="ltr">
        {fmtKm(item.km)}
      </span>
    </Link>
  );
}

function SectionTitle({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <h2 className="font-display text-[28px] font-semibold leading-none text-ink sm:text-[32px]">{title}</h2>
      {href && link && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-ink-2 hover:text-terra-600">
          {link} <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

// ── Search results (?q=) ─────────────────────────────────────────────

function QueryResults() {
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const { t } = useT();
  const { items } = useNearItems();
  const matches = useMemo(() => {
    if (q.length < 2) return [];
    const needle = normalise(q);
    const words = needle.split(" ").filter(Boolean);
    return items
      .filter((i) => {
        const hay = normalise(`${i.name} ${t(`one.${i.kind}` as Key)} ${t(`kind.${i.kind}` as Key)} ${i.town} ${t(`area.${i.town}` as Key)}`);
        return words.every((w) => hay.includes(w));
      })
      .slice(0, 9);
  }, [q, items, t]);
  if (!q) return null;
  return (
    <div className="space-y-8">
      {matches.length > 0 && (
        <section>
          <SectionTitle title={t("home.matches", { q })} href={`/map?q=${encodeURIComponent(q)}`} link={t("home.onMap")} />
          <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((i) => (
              <NearRow key={i.id} item={i} />
            ))}
          </div>
        </section>
      )}
      <SearchResults />
    </div>
  );
}

// ── Near you ─────────────────────────────────────────────────────────

const everyday: OsmKind[] = ["cafe", "food", "grocery", "beach", "park", "sight", "stay", "shop"];

function Nearby() {
  const { t } = useT();
  const { items, loading } = useNearItems();
  const [kind, setKind] = useState<OsmKind | "all">("all");
  const shown = useMemo(() => items.filter((i) => (kind === "all" ? everyday.includes(i.kind) : i.kind === kind)).slice(0, 6), [items, kind]);
  const kinds = kindOrder.filter((k) => k !== "worship");

  return (
    <section id="nearby" className="scroll-mt-24">
      <SectionTitle title={t("home.nearby")} href="/map?near=1" link={t("home.allOnMap")} />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label={t("home.nearby")}>
        {(["all", ...kinds] as const).map((k) => {
          const on = kind === k;
          const Icon = k === "all" ? null : kindMeta[k].icon;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() => setKind(k)}
              className={cx(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors",
                on ? "bg-ink text-ivory" : "bg-sand-100/80 text-ink-2 hover:bg-sand-200",
              )}
            >
              {Icon && <Icon className="h-4 w-4" />}
              {k === "all" ? t("common.all") : t(kindMeta[k].key)}
            </button>
          );
        })}
      </div>
      {loading && shown.length < 4 ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-[68px] rounded-2xl skeleton" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <p className="py-6 text-[14px] text-ink-3">{t("home.noPlaces")}</p>
      ) : (
        <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((i) => (
            <NearRow key={i.id} item={i} />
          ))}
        </div>
      )}
    </section>
  );
}

// ── What's happening (a few curated events) ──────────────────────────

function WhatsHappening() {
  const events = useHayya((s) => s.events);
  const { list, total } = useMemo(() => {
    const up = events.filter((e) => e.status === "Published" && new Date(e.end) >= DEMO_NOW).sort((a, b) => a.start.localeCompare(b.start));
    const featured = up.filter((e) => e.featured);
    const pick = [...featured, ...up.filter((e) => !e.featured)].slice(0, 4).sort((a, b) => a.start.localeCompare(b.start));
    return { list: pick, total: up.length };
  }, [events]);
  return (
    <section>
      <SectionTitle title={tx("What's happening?")} href="/events" link={tx("Explore all events ({v0})", { v0: total })} />
      {list.length ? (
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
          {list.map((e) => (
            <div key={e.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
              <EventCard event={e} layout="wide" />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-3">{tx("No upcoming events yet.")}</p>
      )}
    </section>
  );
}

// ── Organise (prominent) ─────────────────────────────────────────────

/** Organisers (and businesses) get the organising tools; residents get a way to suggest ideas or apply. */
function OrganiseForRole() {
  const role = useHayya((s) => s.role);
  if (role === "admin") return null;
  if (role === "member") return <ResidentBand />;
  return (
    <div className="grid gap-4">
      {role === "organiser" ? (
        <SwipeAway id="organise-idea-box" dark={false}>
          <OrganiseBand />
        </SwipeAway>
      ) : (
        <OrganiseBand />
      )}
      {role === "organiser" && <HomeIdeas />}
    </div>
  );
}

function ResidentBand() {
  return (
    <section aria-labelledby="idea-title" className="relative overflow-hidden rounded-[28px] bg-night-900 text-ivory shadow-card">
      <Photo src="/images/milkyway.jpg" alt="" sizes="(max-width: 1024px) 100vw, 1100px" className="opacity-50" />
      <span className="absolute inset-0 bg-gradient-to-r from-night-900/90 via-night-900/60 to-transparent rtl:bg-gradient-to-l" aria-hidden="true" />
      <div className="relative max-w-xl p-6 sm:p-8">
        <h2 id="idea-title" className="font-display text-[24px] font-bold leading-tight sm:text-[30px]">
          {tx("Wish there was an event near you?")}
        </h2>
        <p className="mt-2 text-[14px] text-white/85">{tx("Suggest it anonymously. Organisers see the idea, never your name.")}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <LinkButton href="/ideas/new" icon={<Lightbulb className="h-4 w-4" />}>
            {tx("Suggest an idea")}
          </LinkButton>
          <Link href="/profile/organiser" className="inline-flex h-10 items-center rounded-full px-3 text-[13.5px] font-semibold text-white/90 hover:text-white">
            {tx("Want to organise yourself?")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function OrganiseBand() {
  const role = useHayya((s) => s.role);
  const drafts = useHayya((s) => s.drafts);
  const accountId = useHayya((s) => s.accountId);
  const me = currentUserId(role, accountId);
  const draft = drafts.filter((d) => d.ownerId === me).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const steps = [
    { icon: Lightbulb, title: tx("Plan it"), body: tx("Start from an idea or a template.") },
    { icon: Handshake, title: tx("Team up with local businesses"), body: tx("Ask home businesses and farms to supply or support it.") },
    { icon: Users, title: tx("Bring people together"), body: tx("Visitors and residents sign up and come.") },
  ];
  return (
    <section aria-labelledby="organise-title" className="overflow-hidden rounded-[28px] border border-line bg-white shadow-card">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div className="p-6 sm:p-8 lg:p-10">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-olive-50 px-2.5 py-1 text-[12.5px] font-semibold text-olive-600">
            <Sparkles className="h-3.5 w-3.5" /> {tx("Organise")}
          </p>
          <h2 id="organise-title" className="type-page">
            {tx("Have an idea? Make it happen.")}
          </h2>
          <ol className="mt-6 grid gap-4">
            {steps.map((st, i) => (
              <li key={st.title} className="flex gap-3.5">
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-terra-50 text-terra-600">
                  <st.icon className="h-5 w-5" />
                  <span className="absolute -end-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-ivory">{i + 1}</span>
                </span>
                <span>
                  <span className="block text-[15px] font-semibold text-ink">{st.title}</span>
                  <span className="block text-[13.5px] text-ink-2">{st.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-wrap gap-2">
            <LinkButton href="/organise/new" size="lg" variant="dark" icon={<Plus className="h-4 w-4" />}>
              {tx("Create an Event")}
            </LinkButton>
            <LinkButton href="/organise/funding" size="lg" variant="secondary" icon={<HandCoins className="h-4 w-4" />}>
              {tx("Find funding")}
            </LinkButton>
            <LinkButton href="/organise" size="lg" variant="ghost">
              {tx("Explore Organising Tools")}
            </LinkButton>
          </div>
          {draft && (
            <Link href={`/organise/new?draft=${draft.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink">
              {tx("Continue your draft: {v0}", { v0: draft.form.title || tx("Untitled event") })} <ArrowRight className="flip-rtl h-4 w-4" />
            </Link>
          )}
        </div>
        <div className="relative hidden min-h-[320px] lg:block">
          <Photo src="/images/heritage.jpg" alt="" sizes="(min-width: 1024px) 40vw, 0px" />
          <div className="absolute inset-0 bg-gradient-to-r from-white/30 to-transparent rtl:bg-gradient-to-l" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

// ── Previews of the rest of Hayya ────────────────────────────────────

function Previews() {
  const tiles = [
    { href: "/map", title: tx("Live Map"), img: "/images/liwa.jpg" },
    { href: "/market", title: tx("Marketplace"), img: "/images/luqaimat.jpg" },
    { href: "/community", title: tx("Community"), img: "/images/ghaf.jpg" },
    { href: "/play", title: tx("Play"), img: "/images/falcon.jpg" },
  ];
  return (
    <section>
      <SectionTitle title={tx("More in Hayya")} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((x) => (
          <Link key={x.href} href={x.href} className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow hover:shadow-lift">
            <div className="relative aspect-[16/10] overflow-hidden bg-sand-100">
              <Photo src={x.img} alt="" sizes="(max-width: 1024px) 50vw, 320px" className="transition-transform duration-700 group-hover:scale-105" />
            </div>
            <div className="px-3 py-2.5">
              <p className="flex items-center justify-between gap-2 font-semibold">
                {x.title} <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-3 rtl:-scale-x-100" />
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function OsmCredit() {
  const { t } = useT();
  return (
    <p className="pb-4 text-center text-[12px] text-ink-3">
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:text-ink-2">
        {t("home.osmCredit")}
      </a>
    </p>
  );
}
