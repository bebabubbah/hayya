"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { InstallApp, ServiceWorker } from "./InstallApp";
import { usePathname, useRouter } from "next/navigation";
import { markSignedOut } from "@/lib/session";
import { loadAccount, storedAccountActive } from "@/lib/account";
import { useMe } from "./useMe";
import { LogOut, Menu, RefreshCcw, Repeat2, Compass } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { storedRole, useHayya } from "@/store/useHayya";
import { cx } from "@/lib/format";
import { Avatar } from "@/components/ui/primitives";
import { Toaster, toast } from "@/components/ui/Toast";
import { Tour, startTour } from "./Tour";
import { mobileNav, navFor, tourId, workspaceNav, type NavItem } from "./nav";
import { TopBar } from "./TopBar";
import { RoleSwitcher } from "./RoleSwitcher";
import { Celebration } from "./Celebration";
import { MobileMenu } from "./MobileMenu";
import { LeafWatcher } from "@/components/ghaf/LeafWatcher";
import { LangSwitch, LangSync } from "./LangSwitch";
import { useT, tx } from "@/lib/i18n";
import { resetAndResync, startSync, withoutPushAsync } from "@/lib/sync/client";
import { useAccount } from "@/lib/platform";
import { applyAccount } from "./accountSession";

function Hydrator() {
  useEffect(() => {
    void withoutPushAsync(() => useHayya.persist.rehydrate()).then(() => {
      const r = storedRole();
      if (r && r !== useHayya.getState().role) useHayya.setState({ role: r });
      // this tab was signed in with the device's own account: restore it (and re-share its public profile)
      const own = loadAccount();
      const deviceAccount = !!own && storedAccountActive();
      if (deviceAccount) useHayya.getState().signInAccount(own);
      startSync();
      // a Hayya account signed in on the server (residents, organisers, businesses, administrators)
      void useAccount.getState().load().then((a) => {
        if (a && !deviceAccount) applyAccount(a);
      });
    });
    // Another tab on this device saved: take its data (chat, RSVPs, proposals). The persona is not part of
    // the shared data, so two tabs can act as two different people.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== useHayya.persist.getOptions().name) return;
      const role = useHayya.getState().role;
      void withoutPushAsync(() => useHayya.persist.rehydrate()).then(() => {
        if (useHayya.getState().role !== role) useHayya.setState({ role });
      });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string | null; onNavigate?: () => void }) {
  const { t } = useT();
  const active = pathname ? item.match(pathname) : false;
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      data-tour={tourId(item.href)}
      aria-current={active ? "page" : undefined}
      className={cx(
        "group flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition-colors",
        active ? "bg-white text-ink shadow-card" : item.prominent ? "bg-ink/[0.04] text-ink hover:bg-sand-100" : "text-ink-2 hover:bg-sand-100 hover:text-ink",
      )}
    >
      <Icon className={cx("h-[18px] w-[18px]", active || item.prominent ? "text-ink" : "text-ink-3 group-hover:text-ink-2")} strokeWidth={2} />
      {t(item.k)}
    </Link>
  );
}

function SidebarNav({ pathname }: { pathname: string | null }) {
  const role = useHayya((s) => s.role);
  const { t } = useT();
  const ws = workspaceNav[role];
  const { primary, more } = navFor(role);
  return (
    <nav aria-label={t("shell.mainNav")} className="flex flex-col gap-0.5">
      {primary.map((item) => (
        <NavLink key={item.href} item={item} pathname={pathname} />
      ))}
      <p className="mb-1 mt-5 px-3 text-[12.5px] font-semibold text-ink-3">{t("nav.more")}</p>
      {more.map((item) => (
        <NavLink key={item.href} item={item} pathname={pathname} />
      ))}
      {ws && (
        <>
          <p className="mb-1 mt-5 px-3 text-[12.5px] font-semibold text-ink-3">{t("nav.workspace")}</p>
          <NavLink item={ws} pathname={pathname} />
        </>
      )}
    </nav>
  );
}

function SidebarNavWithPath() {
  const pathname = usePathname();
  return <SidebarNav pathname={pathname} />;
}

function MobileTabs({ onMore }: { onMore: () => void }) {
  const pathname = usePathname();
  const role = useHayya((s) => s.role);
  const { t } = useT();
  const items = mobileNav(role);
  return (
    <nav aria-label={t("shell.mainNav")} className="fixed inset-x-0 bottom-0 z-[1200] border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-6">
        {items.map((item) => {
          const active = item.match(pathname ?? "");
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} data-tour={tourId(item.href)} aria-current={active ? "page" : undefined} className="flex flex-col items-center gap-0.5 py-2.5">
              <span className={cx("flex h-7 w-11 items-center justify-center rounded-full transition-colors", item.prominent ? "bg-ink text-ivory" : active && "bg-sand-200")}>
                <Icon className={cx("h-[20px] w-[20px]", item.prominent ? "text-ivory" : active ? "text-ink" : "text-ink-3")} strokeWidth={active ? 2.3 : 2} />
              </span>
              <span className={cx("text-[11px] font-semibold", active ? "text-ink" : "text-ink-3")}>{t(item.ks)}</span>
            </Link>
          );
        })}
        <button type="button" onClick={onMore} data-tour="nav-more" className="flex flex-col items-center gap-0.5 py-2.5">
          <span className="flex h-7 w-12 items-center justify-center rounded-full">
            <Menu className="h-[20px] w-[20px] text-ink-3" />
          </span>
          <span className="text-[11px] font-semibold text-ink-3">{t("common.more")}</span>
        </button>
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [switcher, setSwitcher] = useState(false);
  const [more, setMore] = useState(false);
  const me = useMe();
  const { t, lang } = useT();
  const router = useRouter();
  const signOut = () => {
    markSignedOut();
    void useAccount.getState().signOut();
    setMore(false);
    router.push("/signin");
  };

  return (
    <div className="min-h-dvh bg-ivory">
      <Hydrator />
      <LangSync />
      <LeafWatcher />
      <ServiceWorker />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[5000] focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-ivory">
        {t("shell.skip")}
      </a>

      {/* Desktop sidebar */}
      {/* Scrolls on its own when the window is too short to show everything. */}
      <aside className="sidebar-scroll fixed inset-y-0 start-0 z-[1100] hidden w-[264px] flex-col overflow-y-auto overscroll-contain border-e border-line bg-paper px-4 pb-4 pt-6 lg:flex">
        <Link href="/" className="mb-8 px-2" aria-label={t("shell.home")}>
          <Logo />
        </Link>
        <Suspense fallback={<SidebarNav pathname={null} />}>
          <SidebarNavWithPath />
        </Suspense>

        <div className="mt-auto space-y-3 pt-6">
          <div className="rounded-2xl border border-line bg-white p-3">
            <p className="mb-2 text-[12.5px] font-semibold text-ink-3">{me.own ? tx("Signed in as") : t("shell.demoRole")}</p>
            <div className="flex items-center gap-2.5">
              <Avatar name={me.name} color={me.color} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-ink">{me.name}</p>
                <p className="truncate text-[12px] text-ink-2">{me.label}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSwitcher(true)}
              className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-sand-100 text-[13px] font-semibold text-ink transition-colors hover:bg-sand-200"
            >
              <Repeat2 className="h-4 w-4" /> {t("shell.switchRole")}
            </button>
            <button
              type="button"
              onClick={signOut}
              className="mt-1.5 flex h-8 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-semibold text-ink-2 transition-colors hover:bg-sand-100 hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" /> {tx("Sign out")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              void resetAndResync();
              toast(t("shell.resetDone"), t("shell.resetBody"), "info");
            }}
            className="flex w-full items-center justify-center gap-1.5 text-[12px] font-medium text-ink-3 hover:text-ink-2"
          >
            <RefreshCcw className="h-3.5 w-3.5" /> {t("shell.reset")}
          </button>
          <button type="button" onClick={startTour} className="flex w-full items-center justify-center gap-1.5 text-[12px] font-medium text-ink-3 hover:text-ink-2">
            <Compass className="h-3.5 w-3.5" /> {tx("Take the tour")}
          </button>
          <LangSwitch className="w-full justify-center" />
          <InstallApp className="mt-3" />
          <Link href="/about" className="mt-2 block text-center text-[11.5px] font-semibold text-ink-2 hover:text-ink">
            {tx("How Hayya could run")}
          </Link>
          <Link href="/credits" className="block text-center text-[11.5px] text-ink-3 hover:text-ink-2">
            {t("shell.credits")}
          </Link>
        </div>
      </aside>

      <div className="lg:ps-[264px]">
        <TopBar onSwitchRole={() => setSwitcher(true)} />
        {/* Keyed by language so every page re-renders its text when English/Arabic is switched. */}
        <main id="main" key={lang} className="pb-28 lg:pb-12">
          {children}
        </main>
      </div>

      <Suspense fallback={null}>
        <MobileTabs onMore={() => setMore(true)} />
      </Suspense>
      <MobileMenu open={more} onClose={() => setMore(false)} onSwitchRole={() => { setMore(false); setSwitcher(true); }} onSignOut={signOut} />
      <RoleSwitcher open={switcher} onClose={() => setSwitcher(false)} />
      <Celebration />
      <Suspense fallback={null}>
        <Tour />
      </Suspense>
      <Toaster />
    </div>
  );
}
