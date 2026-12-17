"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Bell, BellOff, CalendarDays, ChevronDown, MapPin, Menu, Plus, ShieldCheck, Sprout, Volume2, VolumeX, X } from "lucide-react";
import { useHayya, publicContributions } from "@/store/useHayya";
import { CATEGORY_AR, type GhafStory } from "@/data/ghaf";
import { BRANCHES, branchOf, publicName, type Contribution } from "@/data/sharing";
import { placeById } from "@/data/places";
import { addDays, fallenLeaves, storyForDay, totalLeaves } from "@/lib/ghafSchedule";
import { dubaiAt, type SkyState } from "@/lib/skyClock";
import { translate, useT, type Lang, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { toast } from "@/components/ui/Toast";
import { SkyChip, SkyTimePanel } from "@/components/journey/SkyTime";
import { LangSwitch } from "@/components/shell/LangSwitch";
import { BranchIcon, MediaPhoto } from "@/components/sharing/parts";
import { GhafLeaf } from "./GhafLeaf";
import { useGhafDay } from "./useGhafDay";
import type { CommunityLeaf, GhafApi, TodayState } from "./world/ghafEngine";
import type { JourneySound } from "@/components/journey/world/journeySound";

type Phase = "loading" | "ready" | "entered" | "unsupported";
type Panel = { story: GhafStory; day: string; today: boolean } | null;

const rmQuery = "(prefers-reduced-motion: reduce)";
const subscribeRM = (cb: () => void) => {
  const m = window.matchMedia(rmQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useReducedMotion = () => useSyncExternalStore(subscribeRM, () => window.matchMedia(rmQuery).matches, () => false);
const useHydrated = () =>
  useSyncExternalStore(
    (cb) => useHayya.persist.onFinishHydration(cb),
    () => useHayya.persist.hasHydrated(),
    () => false,
  );

const glass = "border border-white/10 bg-[#0d0f1a]/60 backdrop-blur-xl";

function untilMidnight(now: Date, lang: Lang) {
  const mins = Math.max(1, Math.round((dubaiAt(now, 1440).getTime() - now.getTime()) / 60000));
  const h = Math.floor(mins / 60);
  return h ? translate(lang, "ghaf.h", { h, m: mins % 60 }) : translate(lang, "ghaf.m", { m: mins });
}

/** Leaves for every approved contribution and approved journal memory, in a stable order. */
function communityLeaves(): { leaves: CommunityLeaf[]; byId: Map<string, Contribution> } {
  const s = useHayya.getState();
  const list = publicContributions(s).filter((c) => c.leafId && c.availability !== "Archived");
  list.sort((a, b) => (a.approvedAt ?? a.submittedAt).localeCompare(b.approvedAt ?? b.submittedAt));
  return {
    leaves: list.map((c) => ({ id: c.id, leafId: c.leafId!, branch: branchOf(c.category).branch, grown: s.grownLeaves.includes(c.leafId!) })),
    byId: new Map(list.map((c) => [c.id, c])),
  };
}

export function GhafMode() {
  const { t, pick, date, lang, isAr } = useT();
  const { day, realDay, qa } = useGhafDay();
  const params = useSearchParams();
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const read = useHayya((s) => s.ghaf.read);
  const alerts = useHayya((s) => !!s.ghaf.notify);
  const readGhafStory = useHayya((s) => s.readGhafStory);
  const setLeafAlerts = useHayya((s) => s.setLeafAlerts);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<GhafApi | null>(null);
  const soundRef = useRef<JourneySound | null>(null);
  const pendingStart = useRef(false);
  const hintRef = useRef<HTMLDivElement>(null);
  const commRef = useRef<Map<string, Contribution>>(new Map());
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [leaf, setLeaf] = useState<Contribution | null>(null);
  const [legend, setLegend] = useState(false);
  const [commCount, setCommCount] = useState<number[]>([0, 0, 0, 0]);
  const [today, setToday] = useState<TodayState>("onTree");
  const [sky, setSky] = useState<SkyState | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  const fallen = useMemo(() => (day ? fallenLeaves(day) : []), [day]);
  const todayStory = day ? storyForDay(day) : null;
  const collected = fallen.filter((f) => read.includes(f.story.id)).length;
  const waiting = fallen.filter((f) => f.day !== day && !read.includes(f.story.id));
  const onTree = Math.max(0, totalLeaves - fallen.length);
  const commTotal = commCount.reduce((a, b) => a + b, 0);

  const live = useRef({ day, realDay, fallen, lang });
  useEffect(() => {
    live.current = { day, realDay, fallen, lang };
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const tick = () => setNow(new Date());
    queueMicrotask(tick);
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);

  // build the world once the day and saved progress are known
  useEffect(() => {
    const canvas = canvasRef.current;
    const input = scrollRef.current;
    if (!day || !hydrated || !canvas || !input) return;
    let cancelled = false;
    let api: GhafApi | null = null;
    if (!document.createElement("canvas").getContext("webgl2")) {
      queueMicrotask(() => setPhase("unsupported"));
      return;
    }
    const story = storyForDay(day);
    const done = useHayya.getState().ghaf.read.includes(story.id);
    const fellKey = `ghaf-fell-${day}`;
    const fell = (() => {
      try {
        return sessionStorage.getItem(fellKey) === "1";
      } catch {
        return false;
      }
    })();
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const hi = !coarse && window.innerWidth > 820 && (navigator.hardwareConcurrency ?? 8) >= 4;
    const comm = communityLeaves();
    commRef.current = comm.byId;
    queueMicrotask(() => {
      setPhase("loading");
      setProgress(0);
      setToday(done ? "collected" : fell ? "landed" : "onTree");
      setCommCount([0, 1, 2, 3].map((b) => comm.leaves.filter((l) => l.branch === b).length));
    });
    import("./world/ghafEngine")
      .then(({ createGhafWorld }) =>
        createGhafWorld(canvas, input, {
          quality: hi ? "high" : "low",
          reducedMotion: reduced,
          onTree: Math.max(0, totalLeaves - fallenLeaves(day).length),
          today: { id: story.id, start: done ? "collected" : fell ? "landed" : "fall" },
          community: comm.leaves,
          onLoad: (p) => !cancelled && setProgress(p),
          onToday: (st) => {
            if (cancelled) return;
            setToday(st);
            if (st === "landed") {
              try {
                sessionStorage.setItem(fellKey, "1");
              } catch {}
            }
          },
          onCollect: (id) => {
            const { day: d, realDay: rd, fallen: fl } = live.current;
            const item = fl.find((f) => f.story.id === id);
            if (!item || !d) return;
            const isToday = !!rd && d === rd && id === storyForDay(rd).id;
            useHayya.getState().readGhafStory(id, isToday ? rd : null);
            soundRef.current?.chime();
            api?.setInputEnabled(false);
            setLeaf(null);
            setPanel({ story: item.story, day: item.day, today: item.day === d });
          },
          onTreeLeaf: (i) => {
            const l = live.current.lang;
            toast(i === 0 ? translate(l, "ghaf.fallTomorrow") : translate(l, "ghaf.fallIn", { n: i + 1 }), translate(l, "ghaf.fallBody"), "info");
          },
          onCommunityLeaf: (id) => {
            const c = commRef.current.get(id);
            if (!c) return;
            setLeaf(c);
            api?.highlight(id);
          },
          onGrown: (ids) => {
            useHayya.getState().markLeavesGrown(ids);
            const b = Number(ids[0]?.split("-")[1] ?? 0);
            const l = live.current.lang;
            soundRef.current?.chime();
            toast(translate(l, "ghaf.newLeaf", { branch: translate(l, BRANCHES[b]?.label ?? "cat.memory") }), undefined, "success");
          },
          onSky: (st) => !cancelled && setSky(st),
          onFrame: (p) => {
            if (hintRef.current) hintRef.current.style.opacity = String(1 - Math.min(1, p * 8));
          },
        }),
      )
      .then((w) => {
        if (cancelled) return w.dispose();
        api = w;
        worldRef.current = w;
        setPhase((ph) => (ph === "entered" ? ph : "ready"));
        if (pendingStart.current) {
          pendingStart.current = false;
          w.start();
        }
      })
      .catch(() => !cancelled && setPhase("unsupported"));
    return () => {
      cancelled = true;
      api?.dispose();
      worldRef.current = null;
    };
  }, [day, hydrated, reduced]);

  // ?leaf=<leafId> (from the Sharing Circle) opens that community leaf once inside
  const leafParam = params.get("leaf");
  useEffect(() => {
    if (phase !== "entered" || !leafParam) return;
    const c = [...commRef.current.values()].find((x) => x.leafId === leafParam);
    if (!c) return;
    queueMicrotask(() => setLeaf(c));
    worldRef.current?.highlight(c.id);
  }, [phase, leafParam]);

  useEffect(() => () => soundRef.current?.dispose(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setTimeOpen(false);
      setMenu(false);
      setPanel(null);
      setLeaf(null);
      setLegend(false);
      worldRef.current?.highlight(null);
      worldRef.current?.setInputEnabled(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // keep the soundscape matched to the hour: wind, birds by day, crickets by night
  useEffect(() => {
    if (!sky || !soundRef.current) return;
    const dayK = Math.min(1, Math.max(0, (sky.sun.alt + 6) / 8));
    const nightK = Math.min(1, Math.max(0, (-sky.sun.alt - 2) / 8));
    soundRef.current.setMix({ wind: 0.8, birds: dayK * 0.6, water: 0, waves: 0, crickets: nightK * 0.8 });
  }, [sky]);

  const startSound = () => {
    if (soundRef.current) return soundRef.current.setOn(true);
    void import("@/components/journey/world/journeySound").then(({ createJourneySound }) => {
      soundRef.current = createJourneySound();
      soundRef.current?.setOn(true);
      soundRef.current?.setMix({ wind: 0.8, birds: 0.3, water: 0, waves: 0, crickets: 0.3 });
    });
  };

  const enter = (withSound: boolean) => {
    setSoundOn(withSound);
    if (withSound) startSound();
    if (worldRef.current) worldRef.current.start();
    else pendingStart.current = true;
    setPhase("entered");
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) startSound();
    else soundRef.current?.setOn(false);
  };

  const toggleAlerts = async () => {
    if (alerts) {
      setLeafAlerts(false);
      return toast(t("ghaf.alertsOffToast"), t("ghaf.alertsOffBody"), "info");
    }
    if (!("Notification" in window)) return toast(t("ghaf.noNotif"), t("ghaf.noNotifBody"), "warn");
    const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (perm !== "granted") return toast(t("ghaf.blocked"), t("ghaf.blockedBody"), "warn");
    setLeafAlerts(true);
    toast(t("ghaf.alertsOn"), t("ghaf.alertsOnBody"));
  };

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    worldRef.current?.setScroll(max > 0 ? el.scrollTop / max : 0);
  };

  const closePanel = () => {
    setPanel(null);
    worldRef.current?.setInputEnabled(true);
  };
  const closeLeaf = () => {
    setLeaf(null);
    worldRef.current?.highlight(null);
  };
  const openMenu = (on: boolean) => {
    setMenu(on);
    worldRef.current?.setInputEnabled(!on);
  };
  const openStory = (s: GhafStory, d: string) => {
    const isToday = !!realDay && day === realDay && s.id === storyForDay(realDay).id;
    readGhafStory(s.id, isToday ? realDay : null);
    setMenu(false);
    setLeaf(null);
    worldRef.current?.setInputEnabled(false);
    setPanel({ story: s, day: d, today: d === day });
  };
  const setPreviewMin = (m: number | null) => {
    setPreview(m);
    worldRef.current?.setTimeOverride(m === null ? null : dubaiAt(new Date(), m));
  };
  const goClose = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: (el.scrollHeight - el.clientHeight) * 0.62, behavior: reduced ? "auto" : "smooth" });
    worldRef.current?.focusToday();
  };
  const fmtDay = (d: string) => date(`${d}T12:00:00+04:00`, { day: "numeric", month: "short" });

  const status =
    today === "onTree"
      ? t("ghaf.s.onTree")
      : today === "falling"
        ? t("ghaf.s.falling")
        : today === "landed"
          ? t("ghaf.s.landed")
          : `${t("ghaf.s.collected")}${now && !qa ? ` ${t("ghaf.s.next", { t: untilMidnight(now, lang) })}` : ""}`;

  return (
    <div className="fixed inset-0 z-[1500] select-none overflow-hidden bg-[#0b0d16] text-white" style={{ height: "100dvh" }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      <div
        ref={scrollRef}
        onScroll={onScroll}
        tabIndex={phase === "entered" ? 0 : -1}
        aria-label={t("ghaf.aria")}
        className={cx("absolute inset-0 cursor-grab outline-none [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden", phase === "entered" && !panel && !menu ? "overflow-y-auto" : "overflow-hidden")}
        style={{ touchAction: "pan-y", overscrollBehavior: "none" }}
      >
        <div style={{ height: "320vh" }} />
      </div>

      {/* label that follows today's leaf on the sand (positioned in screen space, not mirrored) */}
      <button
        ref={(el) => worldRef.current?.setLabel(el)}
        type="button"
        onClick={() => worldRef.current?.pickUp()}
        className="absolute left-0 top-0 flex flex-col items-center gap-1.5 opacity-0 transition-opacity duration-500"
        aria-label={t("ghaf.pickToday")}
      >
        <span className="rounded-full bg-[#f3d37a] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#1a1408] shadow-[0_0_24px_rgba(255,200,110,0.6)]">{t("ghaf.leafLabel")}</span>
        <span className="h-5 w-px bg-[#f3d37a]/80" />
      </button>

      {phase === "entered" && (
        <>
          <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-4 pt-[max(14px,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
            <Link href="/" className="pointer-events-auto flex items-center gap-2" aria-label={t("ghaf.leave")}>
              <ArrowLeft className="h-4 w-4" />
              <GhafLeaf className="h-6 w-6" />
              <span lang="ar" className="text-[15px] text-white/85">
                حكاية غافة
              </span>
            </Link>
            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
              {sky && (
                <span dir="ltr" lang="en" className="contents">
                  <SkyChip sky={sky} preview={preview !== null} open={timeOpen} onClick={() => setTimeOpen((o) => !o)} />
                </span>
              )}
              <LangSwitch className={cx("h-9 rounded-full px-3 text-[12px] font-semibold text-white", glass)} tone="dark" />
              <button type="button" onClick={() => setLegend((o) => !o)} aria-pressed={legend} aria-label={legend ? t("ghaf.legendClose") : t("ghaf.legendToggle")} className={cx("flex h-9 items-center gap-2 rounded-full px-3.5 text-[12px] font-semibold", glass)}>
                <Sprout className="h-4 w-4" /> <span className="hidden sm:inline">{t("ghaf.branches")}</span>
              </button>
              <button type="button" onClick={toggleSound} className={cx("grid h-9 w-9 place-items-center rounded-full", glass)} aria-label={soundOn ? t("ghaf.soundOff") : t("ghaf.soundOn")} aria-pressed={soundOn}>
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button type="button" onClick={() => openMenu(true)} className={cx("flex h-9 items-center gap-2 rounded-full px-3.5 text-[12px] font-semibold", glass)}>
                <Menu className="h-4 w-4" /> <span className="hidden sm:inline">{t("ghaf.leaves")}</span>
              </button>
            </div>
          </header>

          {timeOpen && sky && now && <SkyTimePanel now={now} sky={sky} preview={preview} onPreview={setPreviewMin} onClose={() => setTimeOpen(false)} className="absolute end-4 top-[62px] z-10 sm:end-8 sm:top-[72px]" />}

          {/* branch legend */}
          {legend && !timeOpen && (
            <aside className={cx("absolute end-4 top-[62px] z-10 w-[min(340px,calc(100vw-2rem))] rounded-2xl p-4 sm:end-8 sm:top-[72px]", glass, "bg-[#0d0f1a]/80")} aria-label={t("ghaf.branchesTitle")}>
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/70">{t("ghaf.branchesTitle")}</p>
                <button type="button" onClick={() => setLegend(false)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label={t("common.close")}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-2 space-y-2">
                {BRANCHES.map((b) => (
                  <li key={b.id} className="flex items-start gap-2.5">
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: b.tint }} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                        {t(b.label)} <span className="text-[12px] font-normal text-white/55">· {commCount[b.branch]}</span>
                      </span>
                      <span className="block text-[12px] leading-snug text-white/65">{t(b.desc)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-[12px] text-white/70">
                <p className="flex gap-2">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#f3d37a]" />
                  {t("ghaf.legendHeritage")}
                </p>
                <p className="flex gap-2">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#a9b86a]" />
                  {t("ghaf.legendCommunity")}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/ghaf/sharing" className="rounded-full border border-white/20 px-3 py-1.5 text-[12px] font-semibold hover:bg-white/10">
                  {t("ghaf.m.circle")}
                </Link>
                <Link href="/ghaf/sharing/new" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0d0f1a]">
                  <Plus className="h-3.5 w-3.5" /> {t("ghaf.share")}
                </Link>
              </div>
            </aside>
          )}

          {qa && day && (
            <div role="status" className="absolute left-1/2 top-[62px] -translate-x-1/2 rounded-full border border-saffron-400/60 bg-black/50 px-4 py-1.5 text-[12px] font-semibold text-saffron-100 backdrop-blur">
              {t("ghaf.tester")} · {fmtDay(day)} ·{" "}
              <Link href="/ghaf" className="underline">
                {t("common.today")}
              </Link>
            </div>
          )}

          {/* title and today's status */}
          <section className={cx("pointer-events-none absolute inset-x-0 bottom-[max(24px,env(safe-area-inset-bottom))] px-5 sm:bottom-10 sm:start-8 sm:end-auto sm:max-w-[560px] sm:px-0", leaf && "max-sm:hidden")}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">{t("ghaf.kicker")}</p>
            <h1 className="mt-2 font-display font-semibold text-[44px] leading-[0.95] tracking-[-0.02em] drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)] sm:text-[72px]">{t("ghaf.title")}</h1>
            <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-white/85 sm:text-[15.5px]" aria-live="polite">
              {status}
            </p>
            <p className="mt-1.5 text-[12.5px] text-white/60">
              {t("ghaf.stats", { caught: collected, fallen: fallen.length, onTree })} · {t("ghaf.communityStat", { n: commTotal })}
            </p>
            <div className="pointer-events-auto mt-4 flex flex-wrap gap-2">
              {today === "landed" && (
                <button type="button" onClick={() => worldRef.current?.pickUp()} className="rounded-full bg-[#f3d37a] px-5 py-2.5 text-[13px] font-bold text-[#1a1408]">
                  {t("ghaf.pick")}
                </button>
              )}
              {today === "collected" && todayStory && day && (
                <button type="button" onClick={() => openStory(todayStory, day)} className="rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-[#0d0f1a]">
                  {t("ghaf.readAgain")}
                </button>
              )}
              {waiting.length > 0 && (
                <button type="button" onClick={() => openMenu(true)} className={cx("rounded-full px-4 py-2.5 text-[13px] font-semibold", glass)}>
                  {t("ghaf.waiting", { n: waiting.length })}
                </button>
              )}
              <button type="button" onClick={toggleAlerts} aria-pressed={alerts} className={cx("inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold", glass)}>
                {alerts ? <Bell className="h-4 w-4 text-[#f3d37a]" /> : <BellOff className="h-4 w-4" />}
                {alerts ? t("ghaf.alertsOn") : t("ghaf.alertsOff")}
              </button>
            </div>
          </section>

          <div ref={hintRef} className="pointer-events-none absolute bottom-8 end-6 hidden flex-col items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75 md:flex">
            <span>{t("ghaf.hint")}</span>
            <ChevronDown className={cx("h-4 w-4", !reduced && "animate-bounce")} />
          </div>
          {today === "landed" && !legend && (
            <button type="button" onClick={goClose} className={cx("absolute end-4 top-[62px] rounded-full px-3.5 py-1.5 text-[12px] font-semibold sm:end-8 sm:top-[72px]", glass, timeOpen && "hidden")}>
              {t("ghaf.goLeaf")}
            </button>
          )}

          {/* community leaf: a side panel that leaves the tree in view */}
          {leaf && <LeafPanel c={leaf} onClose={closeLeaf} />}
        </>
      )}

      {/* ─── loader ─── */}
      {phase !== "entered" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0d16] px-6 text-center">
          <svg viewBox="0 0 160 160" className="h-40 w-40" aria-hidden="true">
            <path
              d="M80 150 C81 132 78 116 80 100 M80 100 C70 90 56 84 38 82 M80 100 C90 90 106 84 124 80 M80 104 C77 90 82 80 79 66 M22 84 C12 56 44 26 80 28 C116 26 148 54 138 82 C126 90 104 90 80 88 C56 90 34 92 22 84 Z"
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - progress}
              style={{ transition: "stroke-dashoffset 0.4s ease" }}
            />
            <path d="M20 150 H140" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
            <path d="M104 118 c 3 -4 8 -4 10 0 c -3 3 -7 3 -10 0Z" fill="#f3d37a" opacity={progress} />
          </svg>
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.26em] text-white/55">{t("ghaf.loaderKicker")}</p>
          <h1 className="mt-3 font-display font-semibold text-[40px] leading-[0.98] tracking-[-0.02em] sm:text-[60px]">{t("ghaf.title")}</h1>
          {!isAr && (
            <p lang="ar" dir="rtl" className="mt-2 font-display font-semibold text-[22px] text-white/75 sm:text-[28px]">
              حكاية غافة
            </p>
          )}
          <div className="mt-8 flex min-h-[48px] flex-wrap items-center justify-center gap-3">
            {phase === "ready" ? (
              <>
                <button type="button" onClick={() => enter(true)} className="rounded-full bg-white px-7 py-3 text-[14px] font-semibold text-[#0b0d16]" autoFocus>
                  {t("ghaf.enterSound")}
                </button>
                <button type="button" onClick={() => enter(false)} className="rounded-full border border-white/25 px-5 py-3 text-[13px] font-semibold text-white/85 hover:bg-white/10">
                  {t("ghaf.enterSilent")}
                </button>
              </>
            ) : phase === "unsupported" ? (
              <p className="max-w-xs text-[14px] text-white/75">
                {t("ghaf.unsupported")}{" "}
                <Link href="/ghaf/journal" className="font-semibold underline">
                  {t("ghaf.journal")}
                </Link>
              </p>
            ) : (
              <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/60" role="status">
                {t("ghaf.growing", { p: Math.round(progress * 100) })}
              </p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-5 text-[12.5px] text-white/55">
            <Link href="/ghaf/journal" className="underline-offset-4 hover:text-white hover:underline">
              {t("ghaf.no3d")}
            </Link>
            <Link href="/" className="underline-offset-4 hover:text-white hover:underline">
              {t("ghaf.back")}
            </Link>
            <LangSwitch className="text-[12.5px] text-white/55 hover:text-white" tone="dark" />
          </div>
        </div>
      )}

      {/* ─── story panel ─── */}
      {panel && (
        <div className="absolute inset-0 z-10 flex items-end justify-end sm:items-stretch" role="dialog" aria-modal="true" aria-label={pick(panel.story.title, panel.story.titleAr)}>
          <button type="button" className="absolute inset-0 bg-black/40" onClick={closePanel} aria-label={t("ghaf.closeStay")} />
          <article className={cx("relative max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] p-6 sm:max-h-none sm:w-[460px] sm:rounded-none sm:p-8", glass, "bg-[#0d0f1a]/88")} style={{ animation: "sheet-up 0.45s cubic-bezier(.2,.8,.2,1)" }}>
            <button type="button" onClick={closePanel} className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label={t("common.close")} autoFocus>
              <X className="h-5 w-5" />
            </button>
            <StoryBody story={panel.story} day={panel.day} today={panel.today && !qa} onClose={closePanel} />
          </article>
        </div>
      )}

      {/* ─── leaves menu ─── */}
      {menu && (
        <div className="absolute inset-0 z-20 overflow-y-auto bg-[#0b0d16]/95 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label={t("ghaf.leaves")}>
          <div className="mx-auto flex min-h-full max-w-5xl flex-col px-6 pb-10 pt-6 sm:px-10">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/60">{t("ghaf.menuTitle", { n: collected })}</span>
              <button type="button" onClick={() => openMenu(false)} className="flex h-10 items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.2em]" autoFocus>
                <X className="h-4 w-4" /> {t("common.close")}
              </button>
            </div>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {fallen.map(({ day: d, story }) => {
                const got = read.includes(story.id);
                const isToday = d === day;
                return (
                  <li key={story.id}>
                    <button
                      type="button"
                      onClick={() => (isToday && !got ? (openMenu(false), today === "landed" ? goClose() : undefined) : openStory(story, d))}
                      className="flex w-full items-center gap-3 rounded-2xl border border-white/10 p-2.5 text-start hover:bg-white/5"
                    >
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white/10">
                        <Image src={story.image} alt="" fill sizes="48px" className={cx("object-cover", !got && "opacity-40 blur-[2px]")} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] uppercase tracking-[0.14em] text-white/50">
                          {isToday ? t("common.today") : fmtDay(d)} · {pick(story.category, CATEGORY_AR[story.category])}
                        </span>
                        <span className="block truncate text-[14px] font-semibold">{got ? pick(story.title, story.titleAr) : isToday ? t("ghaf.catchIt") : t("ghaf.waitingRead")}</span>
                      </span>
                      <span className={cx("h-2 w-2 shrink-0 rounded-full", got ? "bg-[#f3d37a]" : "bg-white/25")} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <nav className="mt-10 grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["ghaf.m.circle", "/ghaf/sharing", "ghaf.m.circleD"],
                  ["ghaf.m.roots", "/ghaf/roots", "ghaf.m.rootsD"],
                  ["ghaf.m.journal", "/ghaf/journal", "ghaf.m.journalD"],
                  ["ghaf.m.journey", "/journey", "ghaf.m.journeyD"],
                  ["ghaf.m.back", "/", "ghaf.m.backD"],
                ] as const
              ).map(([k, href]) => (
                <Link key={href} href={href} className="group border-t border-white/15 py-4">
                  <span className="block font-display font-semibold text-[24px] leading-tight group-hover:text-[#f3d37a]">{t(k)}</span>
                </Link>
              ))}
            </nav>
            {day && (
              <p className="mt-8 text-[12px] text-white/40">
                {t("ghaf.forTesters")}{" "}
                <Link className="underline" href={`/ghaf?date=${addDays(day, 1)}`}>
                  {t("ghaf.testerNext")}
                </Link>
                . {t("ghaf.testerNote")}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** A community leaf's contribution, beside the tree (bottom sheet on phones, side card on wider screens). */
function LeafPanel({ c, onClose }: { c: Contribution; onClose: () => void }) {
  const { t, date } = useT();
  const b = branchOf(c.category);
  const who = tx(publicName(c)) || t("share.anonymous");
  return (
    <aside
      className={cx("absolute inset-x-3 bottom-3 z-10 max-h-[46dvh] overflow-y-auto rounded-[24px] p-5 sm:inset-x-auto sm:bottom-auto sm:end-8 sm:top-[120px] sm:max-h-[calc(100dvh-160px)] sm:w-[360px]", glass, "bg-[#0d0f1a]/85")}
      style={{ animation: "sheet-up 0.4s cubic-bezier(.2,.8,.2,1)" }}
      aria-label={t("ghaf.communityLeaf")}
    >
      <button type="button" onClick={onClose} className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" aria-label={t("common.close")} autoFocus>
        <X className="h-4.5 w-4.5" />
      </button>
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/70">
        <span className="grid h-6 w-6 place-items-center rounded-full" style={{ background: `${b.tint}55` }}>
          <BranchIcon cat={c.category} className="h-3.5 w-3.5 text-white" />
        </span>
        {t("ghaf.communityLeaf")} · {t(b.label)}
      </p>
      {c.sample && <p className="mt-2 text-[11px] italic text-white/60">{tx("Demo")}</p>}
      <h2 lang={c.lang} dir={c.lang === "ar" ? "rtl" : "ltr"} className="mt-2 pe-8 text-start font-display font-semibold text-[22px] leading-snug">
        {tx(c.title)}
      </h2>
      {c.photo && c.consent.photo && <MediaPhoto media={c.photo} alt="" className="mt-3 aspect-[16/9] w-full rounded-xl" sizes="360px" />}
      <p lang={c.lang} dir={c.lang === "ar" ? "rtl" : "ltr"} className="user-text mt-3 line-clamp-5 text-start text-[14px] leading-relaxed text-white/85">
        {tx(c.description)}
      </p>
      <p className="mt-3 text-[12px] text-white/55">
        <bdi>{who}</bdi> · <bdi>{date(c.approvedAt ?? c.submittedAt, { day: "numeric", month: "short", year: "numeric" })}</bdi> · {t("share.writtenIn", { lang: t(c.lang === "ar" ? "lang.ar" : "lang.en") })}
      </p>
      <Link href={`/ghaf/sharing?c=${c.id}`} className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#0d0f1a]">
        {t("ghaf.openCircle")}
      </Link>
    </aside>
  );
}

function StoryBody({ story, day, today, onClose }: { story: GhafStory; day: string; today: boolean; onClose: () => void }) {
  const { t, isAr, date } = useT();
  const places = (story.related.places ?? []).map((id) => placeById(id)).filter((p): p is NonNullable<typeof p> => !!p);
  const arSummary = story.bodyAr && (
    <p dir="rtl" lang="ar" className={cx("text-[15.5px] leading-loose text-white/85", !isAr && "border-s-2 border-[#f3d37a] ps-3")}>
      {story.bodyAr}
    </p>
  );
  return (
    <div className="space-y-5 pt-2">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]">
        <span className="rounded-sm bg-[#f3d37a] px-2 py-0.5 text-[#1a1408]">{today ? t("ghaf.todaysLeaf") : t("ghaf.collectedLeaf")}</span>
        <span className="flex items-center gap-1 text-white/60">
          <CalendarDays className="h-3 w-3" /> {t("ghaf.fell", { date: date(`${day}T12:00:00+04:00`, { day: "numeric", month: "short", year: "numeric" }) })}
        </span>
      </div>
      <div>
        <p className="text-[12px] uppercase tracking-[0.16em] text-white/60">{isAr ? CATEGORY_AR[story.category] : <>{story.category} · <span lang="ar">{CATEGORY_AR[story.category]}</span></>}</p>
        {isAr ? (
          <>
            <h2 className="mt-2 text-[26px] font-semibold leading-snug">{story.titleAr}</h2>
            <p lang="en" dir="ltr" className="mt-1 text-start text-[15px] font-semibold uppercase text-white/70">
              {tx(story.title)}
            </p>
          </>
        ) : (
          <>
            <h2 className="mt-2 text-[26px] font-semibold uppercase leading-[1.08]">{tx(story.title)}</h2>
            <p dir="rtl" lang="ar" className="mt-2 text-[20px] font-semibold text-white/85">
              {story.titleAr}
            </p>
          </>
        )}
      </div>
      <figure>
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-white/5">
          <Image src={story.image} alt={tx(story.title)} fill sizes="460px" className="object-cover" />
        </div>
        {story.imageNote && (
          <figcaption lang="en" className="mt-1.5 text-[11.5px] text-white/50">
            {story.imageNote}
          </figcaption>
        )}
      </figure>
      {isAr && arSummary}
      {isAr && <p className="text-[12px] text-white/55">{t("ghaf.storyLang")}</p>}
      <div lang="en" dir="ltr" className="space-y-3 text-start text-[15px] leading-relaxed text-white/90">
        {story.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {!isAr && arSummary}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">{t("ghaf.why")}</h3>
        <p lang="en" dir="ltr" className="mt-1 text-start text-[14px] text-white/80">
          {story.importance}
        </p>
      </div>
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">{t("ghaf.facts")}</h3>
        <ul lang="en" dir="ltr" className="mt-2 space-y-1.5">
          {story.facts.map((f) => (
            <li key={f} className="flex gap-2 text-[14px] text-white/80">
              <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-[#f3d37a]" />
              {f}
            </li>
          ))}
        </ul>
      </div>
      <p className="flex items-start gap-1.5 text-[13px] text-white/70">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span lang="en">{story.location}</span>
      </p>
      {places.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {places.map((p) => (
            <Link key={p.id} href={`/map?place=${p.id}`} className="rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] font-semibold hover:bg-white/10">
              {t("ghaf.onMap", { name: p.name })}
            </Link>
          ))}
        </div>
      )}
      <p className="flex items-start gap-1.5 text-[11.5px] text-white/50">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("ghaf.sources", { s: story.sources.join(" · ") })}
      </p>
      <button type="button" onClick={onClose} className="w-full bg-[#f3d37a] py-3 text-[13px] font-bold uppercase tracking-[0.16em] text-[#1a1408] hover:bg-white">
        {t("ghaf.keep")}
      </button>
    </div>
  );
}
