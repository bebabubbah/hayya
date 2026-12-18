"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Home, PackageSearch, Search, SlidersHorizontal, Store } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businesses, businessById } from "@/data/businesses";
import type { ProductCategory } from "@/lib/types";
import { Chip, EmptyState, PageHeader, SectionHeader, pageClass } from "@/components/ui/primitives";
import { Select, Toggle } from "@/components/ui/Field";
import { BusinessCard, ProductCard, Rail } from "@/components/cards/cards";
import { DemoTag } from "@/components/ui/trust";
import { Photo } from "@/components/ui/Photo";
import { LinkButton } from "@/components/ui/Button";
import { tx } from "@/lib/i18n";
import { useApprovedBusinesses } from "@/lib/platformData";
import { PlatformBusinessCard, PlatformProductCard } from "./PlatformStore";

const cats: (ProductCategory | "All")[] = [
  "All",
  "Homemade food",
  "Traditional food",
  "Coffee & beverages",
  "Farm & fresh produce",
  "Handmade crafts",
  "Clothing & accessories",
  "Local products",
  "Gifts & speciality",
  "Event rentals",
];

type Sort = "featured" | "price-asc" | "price-desc" | "popular";

export function MarketView() {
  const params = useSearchParams();
  const products = useHayya((s) => s.products);
  const { businesses: shops, products: shopProducts } = useApprovedBusinesses();
  const [cat, setCat] = useState<(typeof cats)[number]>("All");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("featured");
  const [homeOnly, setHomeOnly] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const paramKey = params.toString();
  const [seenParams, setSeenParams] = useState<string | null>(null);
  if (paramKey !== seenParams) {
    setSeenParams(paramKey);
    if (params.get("home") === "1") setHomeOnly(true);
    const c = params.get("cat");
    if (c && cats.includes(c as ProductCategory)) setCat(c as ProductCategory);
  }

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = products.filter((p) => {
      const b = businessById(p.businessId);
      if (cat !== "All" && p.category !== cat) return false;
      if (homeOnly && !b?.homeBased) return false;
      if (inStock && (p.availability === "Sold out" || p.availability === "Pre-order")) return false;
      if (needle && !`${p.name} ${p.description} ${b?.name} ${tx(p.name)} ${tx(p.description)} ${tx(b?.name)} ${p.tags.join(" ")}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "popular") sorted.sort((a, b) => (b.saves ?? 0) - (a.saves ?? 0));
    else sorted.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
    return sorted;
  }, [products, cat, q, sort, homeOnly, inStock]);

  const shopList = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return shopProducts.filter((p) => {
      const b = shops.find((x) => x.id === p.businessId);
      if (cat !== "All" && p.category !== cat) return false;
      if (homeOnly && b?.profile.category !== "Home business") return false;
      if (inStock && (p.availability === "Sold out" || p.availability === "Pre-order")) return false;
      if (needle && !`${p.name} ${p.description} ${b?.profile.name} ${b?.profile.area} ${b?.profile.emirate}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [shopProducts, shops, cat, q, homeOnly, inStock]);

  return (
    <div className={pageClass}>
      <PageHeader
        eyebrow={tx("Marketplace")}
        title={tx("Local makers across the UAE")}
        actions={
          <LinkButton href="/business" variant="secondary" size="sm" icon={<Store className="h-4 w-4" />}>
            {tx("Sell on Hayya")}
          </LinkButton>
        }
      />

      {/* Curated feature */}
      <section className="mb-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative min-h-[240px] overflow-hidden rounded-3xl">
          <Photo src="/images/dates.jpg" alt={tx("Fresh khalas dates")} sizes="(max-width:1024px) 100vw, 760px" priority />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent" />
          <div className="relative flex h-full max-w-md flex-col justify-end p-6 text-ivory sm:p-8">
            <p className="text-[12.5px] font-semibold text-saffron-400">{tx("This week's collection")}</p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight">{tx("The Liwa winter table")}</h2>
            <div className="mt-4">
              <LinkButton href="/market/store/b-wadi" variant="primary" size="sm">
                {tx("Shop Al Wadi Family Farm")}
              </LinkButton>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { c: "Homemade food" as const, img: "/images/maamoul.jpg" },
            { c: "Handmade crafts" as const, img: "/images/basket.jpg" },
            { c: "Coffee & beverages" as const, img: "/images/coffeebeans.jpg" },
            { c: "Event rentals" as const, img: "/images/camping.jpg" },
          ].map(({ c, img }) => (
            <button key={c} type="button" onClick={() => { setCat(c); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }} className="group relative min-h-[110px] overflow-hidden rounded-2xl text-start">
              <Photo src={img} alt={tx(c)} sizes="200px" className="transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 to-transparent" />
              <span className="absolute bottom-3 start-3 end-3 text-[14px] font-semibold text-ivory">{tx(c)}</span>
            </button>
          ))}
        </div>
      </section>

      {shops.length > 0 && (
        <section className="mb-10">
          <SectionHeader title={tx("Approved businesses")} />
          <Rail className="sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
            {shops.map((b) => (
              <PlatformBusinessCard key={b.id} business={b} />
            ))}
          </Rail>
        </section>
      )}

      <section className="mb-10">
        <SectionHeader eyebrow={tx("Meet the makers")} title={tx("Independent sellers")} action={<DemoTag label="Sample sellers & prices" />} />
        <Rail className="sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
          {businesses.map((b) => (
            <BusinessCard key={b.id} business={b} />
          ))}
        </Rail>
      </section>

      <section id="catalogue" className="scroll-mt-24">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{tx("Search products")}</span>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search honey, luqaimat, Sadu…")} className="h-11 w-full rounded-xl border border-line-strong bg-white ps-10 pe-3 text-sm focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100" />
          </label>
          <div className="flex gap-2">
            <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={tx("Sort products")} className="w-44">
              <option value="featured">{tx("Featured")}</option>
              <option value="popular">{tx("Most saved")}</option>
              <option value="price-asc">{tx("Price: low to high")}</option>
              <option value="price-desc">{tx("Price: high to low")}</option>
            </Select>
            <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-3.5 text-sm font-semibold">
              <SlidersHorizontal className="h-4 w-4" /> {tx("Filters")}{homeOnly || inStock ? ` (${Number(homeOnly) + Number(inStock)})` : ""}
            </button>
          </div>
        </div>
        {showFilters && (
          <div className="mb-4 grid animate-fade-up gap-2 sm:grid-cols-2">
            <Toggle checked={homeOnly} onChange={setHomeOnly} label={tx("Home businesses only")} />
            <Toggle checked={inStock} onChange={setInStock} label={tx("Available now")} />
          </div>
        )}
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {cats.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(c)} icon={c === "All" && homeOnly ? <Home className="h-3.5 w-3.5" /> : undefined}>
              {tx(c)}
            </Chip>
          ))}
        </div>
        <p className="mb-3 text-[13px] text-ink-3">
          {list.length + shopList.length} {tx("product")}{list.length + shopList.length === 1 ? "" : "s"}
        </p>
        {list.length + shopList.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {shopList.map((p) => (
              <PlatformProductCard key={p.id} product={p} business={shops.find((b) => b.id === p.businessId)} />
            ))}
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<PackageSearch className="h-5 w-5" />} title={tx("No products match")} />
        )}
      </section>
    </div>
  );
}
