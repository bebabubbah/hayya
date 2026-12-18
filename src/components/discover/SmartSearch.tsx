"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { emirateOfArea } from "@/data/uae";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CalendarDays, Loader2, MapPinned, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { places } from "@/data/places";
import { businesses } from "@/data/businesses";
import { interpretQuery, rankEvents, rankPlaces, rankProducts, type Intent } from "@/lib/ai/demo";
import { callAI } from "@/lib/ai/client";
import type { AISource } from "@/lib/types";
import { DEMO_NOW, cx } from "@/lib/format";
import { AIBadge } from "@/components/ui/trust";
import { EmptyState } from "@/components/ui/primitives";
import { EventCard, PlaceCard, ProductCard, Rail } from "@/components/cards/cards";
import { buttonClass } from "@/components/ui/Button";
import { tx } from "@/lib/i18n";

export const examplePrompts = [
  "I want somewhere nice to spend the evening",
  "Family-friendly activities this weekend",
  "Where can I buy fresh local produce?",
  "Any cultural events nearby?",
  "A quiet place for photography",
  "Something fun to do with my friends",
  "Local businesses selling homemade food",
];

const VOCAB = [...new Set([...places.flatMap((p) => p.tags), ...businesses.flatMap((b) => b.tags), "free", "weekend", "evening", "family", "kids", "markets", "food", "crafts", "heritage", "culture", "sports", "youth", "sustainability", "entrepreneurship"])];

export function SearchBox({ initial = "", large = false }: { initial?: string; large?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (prevInitial !== initial) {
    setPrevInitial(initial);
    setQ(initial);
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (v.length < 2) return;
    router.push(`/?q=${encodeURIComponent(v)}#results`, { scroll: false });
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  return (
    <form onSubmit={submit} role="search" className="w-full">
      <label className="relative block">
        <span className="sr-only">{tx("Ask Hayya what you're looking for")}</span>
        <Sparkles className={cx("pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-terra-500", large ? "h-5 w-5" : "h-4 w-4")} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tx("Ask anything")}
          maxLength={300}
          className={cx(
            "w-full rounded-2xl border border-line-strong bg-white ps-12 pe-32 text-ink shadow-card placeholder:text-ink-3 focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100",
            large ? "h-[60px] text-[16px]" : "h-12 text-[15px]",
          )}
        />
        <button type="submit" className={cx(buttonClass("primary", large ? "md" : "sm"), "absolute end-2 top-1/2 -translate-y-1/2")}>
          <Search className="h-4 w-4" /> {tx("Search")}
        </button>
      </label>
    </form>
  );
}

export function PromptChips() {
  const router = useRouter();
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {examplePrompts.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => {
            router.push(`/?q=${encodeURIComponent(p)}#results`, { scroll: false });
            setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
          }}
          className="shrink-0 rounded-full border border-line bg-white/80 px-3 py-1.5 text-[12.5px] font-semibold text-ink-2 transition-colors hover:border-terra-200 hover:bg-terra-50 hover:text-terra-700"
        >
          {tx(p)}
        </button>
      ))}
    </div>
  );
}

/** Reads ?q= and renders AI-interpreted results. Must be inside <Suspense>. */
export function SearchResults() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q")?.trim() ?? "";
  const events = useHayya((s) => s.events);
  const products = useHayya((s) => s.products);
  const area = useHayya((s) => s.area);
  const [answer, setAnswer] = useState<{ q: string; intent: Intent; source: AISource } | null>(null);
  const reqId = useRef(0);
  const intent = q && answer?.q === q ? answer.intent : null;
  const source: AISource = answer?.source ?? "demo";
  const loading = Boolean(q) && answer?.q !== q;

  useEffect(() => {
    if (!q) return;
    const id = ++reqId.current;
    callAI<Intent>({ task: "intent", query: q, vocabulary: VOCAB }, () => interpretQuery(q)).then((r) => {
      if (id !== reqId.current) return;
      setAnswer({ q, intent: r.data, source: r.source });
    });
  }, [q]);

  const results = useMemo(() => {
    if (!intent) return null;
    const inArea = <T extends { area: string }>(x: T) => area === "All" || x.area === area || emirateOfArea(x.area) === area;
    return {
      places: rankPlaces(intent, places.filter(inArea)).slice(0, 8),
      events: rankEvents(intent, events.filter(inArea), DEMO_NOW).slice(0, 8),
      products: rankProducts(intent, products, businesses).slice(0, 8),
    };
  }, [intent, events, products, area]);

  if (!q) return null;
  const total = results ? results.places.length + results.events.length + results.products.length : 0;

  return (
    <section id="results" className="scroll-mt-24 animate-fade-up rounded-3xl border border-line bg-paper/70 p-4 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-ink-3">{tx("Results for")}</p>
          <h2 className="mt-1 type-section">“{tx(q)}”</h2>
          {loading ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-2">
              <Loader2 className="h-4 w-4 animate-spin" /> {tx("Understanding your request…")}
            </p>
          ) : (
            intent && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
                <AIBadge source={source} />
                <span>{tx(intent.summary)}.</span>
                <span className="text-ink-3">
                  {total} {tx("match")}{total === 1 ? "" : "es"}
                  {area !== "All" ? ` · ${tx(area)}` : ` · ${tx("across the UAE")}`}
                </span>
              </div>
            )
          )}
        </div>
        <button type="button" onClick={() => router.push("/", { scroll: false })} className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg px-2 py-1 text-sm font-semibold text-ink-2 hover:bg-sand-100">
          <X className="h-4 w-4" /> {tx("Clear")}
        </button>
      </div>

      {loading && (
        <div className="flex gap-4 overflow-hidden">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 w-[280px] shrink-0 rounded-2xl skeleton" />
          ))}
        </div>
      )}

      {!loading && results && total === 0 && (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title={tx("Nothing matched that yet")}
          action={
            <a href="/map" className={buttonClass("secondary", "sm")}>
              {tx("Open the Live Map")} <ArrowRight className="h-4 w-4" />
            </a>
          }
        />
      )}

      {!loading && results && (
        <div className="space-y-7">
          {results.events.length > 0 && (
            <Group icon={<CalendarDays className="h-4 w-4" />} title={tx("Events")} count={results.events.length}>
              <Rail>
                {results.events.map((r) => (
                  <EventCard key={r.item.id} event={r.item} why={r.why} />
                ))}
              </Rail>
            </Group>
          )}
          {results.places.length > 0 && (
            <Group icon={<MapPinned className="h-4 w-4" />} title={tx("Places")} count={results.places.length}>
              <Rail>
                {results.places.map((r) => (
                  <PlaceCard key={r.item.id} place={r.item} why={r.why} />
                ))}
              </Rail>
            </Group>
          )}
          {results.products.length > 0 && (
            <Group icon={<ShoppingBag className="h-4 w-4" />} title={tx("From local makers")} count={results.products.length}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {results.products.slice(0, 4).map((r) => (
                  <ProductCard key={r.item.id} product={r.item} why={r.why} />
                ))}
              </div>
            </Group>
          )}
        </div>
      )}
    </section>
  );
}

function Group({ icon, title, count, children }: { icon: React.ReactNode; title: string; count: number; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-terra-500 shadow-card">{icon}</span>
        {tx(title)} <span className="text-ink-3">{count}</span>
      </h3>
      {children}
    </div>
  );
}

export function SearchBoxFromParams() {
  const params = useSearchParams();
  return <SearchBox initial={params.get("q") ?? ""} large />;
}
