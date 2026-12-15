"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, MapPin, Search, ShoppingBag } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useHayya } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { Avatar } from "@/components/ui/primitives";
import { CompanionAvatar } from "@/components/companion/CompanionAvatar";
import type { Area } from "@/lib/types";
import { cx } from "@/lib/format";
import { NotificationsMenu } from "./NotificationsMenu";
import { LangSwitch } from "./LangSwitch";
import { SyncBadge } from "./SyncBadge";
import { useT, type Key } from "@/lib/i18n";

const areas: (Area | "All")[] = ["All", "Liwa", "Madinat Zayed", "Mirfa", "Ruwais", "Ghayathi", "Sila", "Sir Bani Yas", "Delma"];

function LocationPicker() {
  const area = useHayya((s) => s.area);
  const setArea = useHayya((s) => s.setArea);
  const [open, setOpen] = useState(false);
  const { t } = useT();
  const areaName = (a: Area | "All") => t(`area.${a === "All" ? "Al Dhafra" : a}` as Key);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex h-10 items-center gap-2 rounded-xl px-2.5 text-start transition-colors hover:bg-sand-100"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-terra-50 text-terra-600">
          <MapPin className="h-4 w-4" />
        </span>
        <span className="leading-tight">
          <span className="block text-[11px] font-semibold text-ink-3">{t("shell.exploring")}</span>
          <span className="flex items-center gap-1 text-[13.5px] font-bold text-ink">
            {t("shell.region", { area: areaName(area) })} <ChevronDown className="h-3.5 w-3.5 text-ink-3" />
          </span>
        </span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[1300]" onClick={() => setOpen(false)} aria-hidden="true" />
          <ul role="listbox" aria-label={t("shell.chooseArea")} className="absolute start-0 top-12 z-[1301] w-64 animate-fade-up rounded-2xl border border-line bg-white p-1.5 shadow-lift">
            {areas.map((a) => (
              <li key={a}>
                <button
                  type="button"
                  role="option"
                  aria-selected={area === a}
                  onClick={() => {
                    setArea(a);
                    setOpen(false);
                  }}
                  className={cx("flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-semibold", area === a ? "bg-terra-50 text-terra-700" : "text-ink-2 hover:bg-sand-50")}
                >
                  {a === "All" ? t("shell.allArea") : areaName(a)}
                </button>
              </li>
            ))}
            <li className="mt-1 border-t border-line px-3 pb-1.5 pt-2.5 text-[12px] text-ink-3">{t("shell.roadmap")}</li>
          </ul>
        </>
      )}
    </div>
  );
}

/** The home page has its own big search, so the bar's search hides there. */
function HomeAware({ home, children }: { home: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  return <>{pathname === "/" ? home : children}</>;
}

export function TopBar({ onSwitchRole }: { onSwitchRole: () => void }) {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const cartCount = useHayya((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const persona = userById(demoAccounts[role].userId)!;
  const pal = useHayya((s) => s.companion3d[demoAccounts[role].userId]);
  const [q, setQ] = useState("");
  const { t, tv } = useT();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    router.push(`/?q=${encodeURIComponent(q.trim())}`);
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
  };

  return (
    <header className="sticky top-0 z-[1000] border-b border-line/70 bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="lg:hidden" aria-label={t("shell.home")}>
          <Logo compact />
        </Link>
        <div className="hidden lg:block">
          <LocationPicker />
        </div>

        <Suspense fallback={<div className="mx-auto hidden w-full max-w-md md:block" />}>
          <HomeAware home={<div className="mx-auto hidden w-full max-w-md md:block" />}>
        <form onSubmit={submit} role="search" className="mx-auto hidden w-full max-w-md md:block">
          <label className="relative block">
            <span className="sr-only">{t("shell.searchLabel")}</span>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("shell.search")}
              className="h-10 w-full rounded-xl border border-line bg-white ps-10 pe-3 text-[14px] placeholder:text-ink-3 focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100"
            />
          </label>
        </form>
          </HomeAware>
        </Suspense>

        <div className="ms-auto flex items-center gap-2">
          <Link
            href="/market/cart"
            aria-label={t("shell.cart", { n: cartCount })}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-2 hover:text-ink"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="absolute -end-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-terra-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>
            )}
          </Link>
          <SyncBadge />
          <LangSwitch className="hidden sm:inline-flex" />
          <NotificationsMenu />
          <button type="button" onClick={onSwitchRole} className="hidden items-center gap-2 rounded-xl py-1 ps-1 pe-2 hover:bg-sand-100 sm:flex" aria-label={t("shell.switchDemoRole")}>
            <span className="relative">
              <Avatar name={persona.name} color={persona.color} size={32} />
              {pal && <CompanionAvatar companion={pal} size={18} className="absolute -bottom-1 -end-1.5" />}
            </span>
            <span className="hidden text-start leading-tight xl:block">
              <span className="block text-[13px] font-semibold text-ink">{tv(persona.name).split(" ")[0]}</span>
              <span className="block text-[11px] text-ink-3">{t(`role.${role}`)}</span>
            </span>
          </button>
        </div>
      </div>
      <div className="border-t border-line/60 px-4 py-1.5 lg:hidden">
        <LocationPicker />
      </div>
    </header>
  );
}
