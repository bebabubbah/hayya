"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, Check, RotateCcw, Sparkles } from "lucide-react";
import { useHayya, currentUserId } from "@/store/useHayya";
import {
  EYE_COLOURS,
  HABITAT_FILTERS,
  SCARF_COLOURS,
  accessoriesFor,
  defaultLook,
  species,
  speciesById,
  type CompanionLook,
  type Expression,
  type EyeStyle,
  type Habitat,
  type Presence,
  type Species,
} from "@/data/companions";
import { isArNow, useT, type Key, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { toast } from "@/components/ui/Toast";
import { SpeciesThumb, CompanionAvatar } from "./CompanionAvatar";
import type { Stage } from "./stage";

const rmQuery = "(prefers-reduced-motion: reduce)";
const useReducedMotion = () =>
  useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(rmQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(rmQuery).matches,
    () => false,
  );

const PRESENCE_TONE: Record<Presence, string> = {
  resident: "bg-olive-50 text-olive-700",
  breeding: "bg-sage-50 text-sage-600",
  migrant: "bg-sky-50 text-sky-800",
  reintroduced: "bg-saffron-50 text-saffron-700",
  rare: "bg-terra-50 text-terra-700",
  historical: "bg-sand-100 text-ink-2",
};

export function PresenceBadge({ p, className }: { p: Presence; className?: string }) {
  const { t } = useT();
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold", PRESENCE_TONE[p], className)}>{t(`comp.pres.${p}` as Key)}</span>;
}

/** The live 3D preview: one renderer, rebuilt when the species or look changes. */
export function LiveStage({ s, look, className, onReady }: { s: Species; look: CompanionLook; className?: string; onReady?: (st: Stage) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const reduced = useReducedMotion();
  const { t } = useT();
  const [hint, setHint] = useState(true);
  const [failed, setFailed] = useState(false);
  const latest = useRef({ s, look });
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
    latest.current = { s, look };
  });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let live = true;
    let st: Stage | null = null;
    import("./stage")
      .then(({ createStage, webglAvailable }) => {
        if (!live) return;
        if (!webglAvailable()) {
          setFailed(true);
          return;
        }
        st = createStage(c, { reducedMotion: reduced, onDrag: () => setHint(false) });
        stage.current = st;
        st.set(latest.current.s, latest.current.look);
        onReadyRef.current?.(st);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      st?.dispose();
      stage.current = null;
    };
  }, [reduced]);
  useEffect(() => {
    // wait one frame so the stage exists after a fresh mount
    const id = requestAnimationFrame(() => stage.current?.set(s, look));
    return () => cancelAnimationFrame(id);
  }, [s, look, reduced]);
  return (
    <div className={cx("relative overflow-hidden rounded-[28px] bg-[radial-gradient(120%_90%_at_50%_10%,#fbf3e4_0%,#efdcbc_55%,#e2c79e_100%)]", className)}>
      {failed ? (
        <p className="grid h-full place-items-center p-6 text-center text-[14px] text-ink-2">{t("comp.noWebgl")}</p>
      ) : (
        <canvas ref={ref} tabIndex={0} aria-label={`${isArNow() ? s.nameAr : s.name}. ${t("comp.drag")}`} className="h-full w-full cursor-grab touch-pan-y outline-none active:cursor-grabbing" />
      )}
      {!failed && (
        <span className={cx("pointer-events-none absolute bottom-3 start-1/2 -translate-x-1/2 rounded-full bg-white/80 px-3 py-1 text-[11.5px] font-semibold text-ink-2 shadow-sm backdrop-blur transition-opacity rtl:translate-x-1/2", !hint && "opacity-0")}>
          {t("comp.drag")}
        </span>
      )}
    </div>
  );
}

function Swatch({ colour, active, onClick, label }: { colour: string; active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cx("h-8 w-8 rounded-full border-2 transition-transform hover:scale-105", active ? "border-ink ring-2 ring-white ring-offset-0" : "border-white shadow-sm")}
      style={{ background: colour }}
    />
  );
}

function Chips<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors", value === o.id ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink-2 hover:border-line-strong")}
        >
          {tx(o.label)}
        </button>
      ))}
    </div>
  );
}

export function CompanionStudio() {
  const { t, pick, isAr, date } = useT();
  const role = useHayya((s) => s.role);
  const userId = currentUserId(role);
  const saved = useHayya((s) => s.companion3d[userId]);
  const save = useHayya((s) => s.saveCompanion3d);
  const [habitat, setHabitat] = useState<Habitat | "all">("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ speciesId: string; look: CompanionLook; name: string } | null>(null);
  const stageRef = useRef<Stage | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const thumbLooks = useMemo(() => Object.fromEntries(species.map((x) => [x.id, defaultLook(x)])) as Record<string, CompanionLook>, []);
  // open the saved companion first, once the saved state has loaded
  const activeId = selected ?? saved?.speciesId ?? null;
  const s = speciesById(activeId ?? undefined);
  const current = draft && draft.speciesId === activeId ? draft : s ? (saved && saved.speciesId === s.id ? { speciesId: s.id, look: saved.look, name: saved.name } : { speciesId: s.id, look: thumbLooks[s.id], name: "" }) : null;
  const dirty = !!draft && !!s && (!saved || saved.speciesId !== draft.speciesId || JSON.stringify(saved.look) !== JSON.stringify(draft.look) || saved.name !== draft.name);

  const list = useMemo(() => species.filter((x) => habitat === "all" || x.habitats.includes(habitat)), [habitat]);

  const choose = (id: string) => {
    setSelected(id);
    const sp = speciesById(id)!;
    setDraft(saved && saved.speciesId === id ? { speciesId: id, look: saved.look, name: saved.name } : { speciesId: id, look: defaultLook(sp), name: draft?.name && draft.speciesId === id ? draft.name : "" });
    if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const setLook = (patch: Partial<CompanionLook>) => {
    if (!current) return;
    const base = current;
    setDraft((d) => { const from = d && d.speciesId === base.speciesId ? d : base; return { ...from, look: { ...from.look, ...patch } }; });
  };

  const onSave = () => {
    if (!current || !s) return;
    const name = current.name.trim() || pick(s.name, s.nameAr).split(" (")[0];
    let thumb: string | undefined;
    try {
      thumb = stageRef.current?.snapshot(224);
    } catch {
      thumb = undefined;
    }
    save(userId, { speciesId: s.id, name, look: current.look, thumb });
    setDraft({ ...current, name });
    toast(t("comp.saved"), t("comp.savedBody", { name }));
  };

  const habitatLabel = (h: Habitat | "all") => t(`comp.hab.${h}` as Key);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Link href="/ghaf" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {t("nav.ghaf")}
      </Link>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-terra-500">{t("comp.kicker")}</p>
          <h1 className="mt-1 font-display text-[34px] font-semibold leading-tight sm:text-[44px]">{t("comp.title")}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{t("comp.intro")}</p>
        </div>
        {saved && (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-2.5 pe-4">
            <CompanionAvatar companion={saved} size={52} />
            <div className="leading-tight">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">{t("comp.current")}</p>
              <p className="text-[15px] font-semibold">{tx(saved.name)}</p>
              <p className="text-[12px] text-ink-3">{t("comp.since", { date: date(saved.createdAt) })}</p>
            </div>
          </div>
        )}
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {(["all", ...HABITAT_FILTERS] as const).map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setHabitat(h)}
            aria-pressed={habitat === h}
            className={cx("rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors", habitat === h ? "bg-ink text-ivory" : "bg-white text-ink-2 ring-1 ring-line hover:bg-sand-50")}
          >
            {habitatLabel(h)}
          </button>
        ))}
        <span className="ms-auto text-[12.5px] text-ink-3">{t("comp.count", { n: list.length })}</span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)]">
        {/* gallery */}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {list.map((x) => {
            const on = x.id === activeId;
            const isSaved = saved?.speciesId === x.id;
            return (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => choose(x.id)}
                  aria-pressed={on}
                  className={cx(
                    "group relative flex w-full flex-col overflow-hidden rounded-[22px] border bg-white text-start transition-all hover:-translate-y-0.5 hover:shadow-card",
                    on ? "border-ink shadow-card" : "border-line",
                  )}
                >
                  <span className="relative block aspect-square bg-[radial-gradient(110%_80%_at_50%_15%,#fbf3e4_0%,#efdcbc_70%,#e6cda6_100%)]">
                    <SpeciesThumb speciesId={x.id} look={isSaved && saved ? saved.look : thumbLooks[x.id]} className="absolute inset-0 h-full w-full p-1.5 transition-transform duration-300 group-hover:scale-[1.04]" />
                    {isSaved && (
                      <span className="absolute end-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-ivory" aria-label={t("comp.current")}>
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </span>
                  <span className="block px-3 pb-3 pt-2">
                    <span className="block truncate text-[14px] font-semibold text-ink">{pick(x.name, x.nameAr)}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-ink-3" lang={isAr ? "en" : "ar"}>
                      {isAr ? x.name : x.nameAr}
                    </span>
                    <PresenceBadge p={x.presence} className="mt-1.5" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* preview and customisation */}
        <div ref={detailRef} className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          {!s || !current ? (
            <div className="grid min-h-[420px] place-items-center rounded-[28px] border border-dashed border-sand-300 bg-sand-50 p-8 text-center">
              <div>
                <Sparkles className="mx-auto h-8 w-8 text-terra-400" />
                <p className="mt-3 font-display text-2xl font-semibold">{t("comp.pick")}</p>
                <p className="mt-1 text-[14px] text-ink-2">{t("comp.intro")}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-[30px] border border-line bg-white p-3 sm:p-4">
              <LiveStage s={s} look={current.look} className="aspect-[5/4] w-full" onReady={(st) => (stageRef.current = st)} />
              <div className="px-2 pb-2 pt-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[26px] font-semibold leading-tight">{pick(s.name, s.nameAr)}</h2>
                    <p className="text-[13px] italic text-ink-3" lang="la">
                      {s.scientific}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <PresenceBadge p={s.presence} />
                    <span className="text-[11.5px] text-ink-3">
                      {t("comp.status")}: {pick(s.status, s.statusAr)}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{pick(s.desc, s.descAr)}</p>
                <dl className="mt-3 grid gap-2 text-[13px]">
                  <div>
                    <dt className="font-semibold text-ink">{t("comp.habitat")}</dt>
                    <dd className="text-ink-2">{pick(s.habitat, s.habitatAr)}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">{t("comp.inUae")}</dt>
                    <dd className="text-ink-2">{pick(s.inUae, s.inUaeAr)}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">{t("comp.facts")}</dt>
                    <dd>
                      <ul className="list-disc space-y-1 ps-4 text-ink-2">
                        {(isAr ? s.factsAr : s.facts).map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terra-500">{t("comp.customise")}</p>
                  <div className="mt-3 grid gap-4">
                    <label className="block">
                      <span className="text-[13px] font-semibold">{t("comp.name")}</span>
                      <input
                        value={current.name}
                        maxLength={24}
                        onChange={(e) => { const name = e.target.value; const base = current; setDraft((d) => ({ ...(d && d.speciesId === base.speciesId ? d : base), name })); }}
                        placeholder={t("comp.namePh")}
                        className="user-text mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-[14px] focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100"
                      />
                    </label>
                    {s.coats.length > 1 && (
                      <div>
                        <span className="text-[13px] font-semibold">{t("comp.coat")}</span>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {s.coats.map((coat, i) => (
                            <button
                              key={coat.name}
                              type="button"
                              onClick={() => setLook({ coat: i })}
                              aria-pressed={current.look.coat === i}
                              className={cx("flex items-center gap-2 rounded-full border py-1 pe-3 ps-1 text-[13px] font-semibold", current.look.coat === i ? "border-ink" : "border-line")}
                            >
                              <span className="h-6 w-6 rounded-full" style={{ background: `linear-gradient(135deg, ${coat.base} 50%, ${coat.belly} 50%)` }} />
                              {pick(coat.name, coat.nameAr)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-[13px] font-semibold">{t("comp.eyes")}</span>
                      <div className="mt-1.5">
                        <Chips<EyeStyle> label={t("comp.eyes")} value={current.look.eyes} onChange={(v) => setLook({ eyes: v })} options={(["round", "almond", "sleepy"] as const).map((id) => ({ id, label: t(`comp.eye.${id}`) }))} />
                      </div>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold">{t("comp.eyeColour")}</span>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {EYE_COLOURS.map((c) => (
                          <Swatch key={c} colour={c} label={c} active={current.look.eyeColour === c} onClick={() => setLook({ eyeColour: c })} />
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold">{t("comp.expression")}</span>
                      <div className="mt-1.5">
                        <Chips<Expression>
                          label={t("comp.expression")}
                          value={current.look.expression}
                          onChange={(v) => setLook({ expression: v })}
                          options={(["happy", "curious", "calm", "sleepy"] as const).map((id) => ({ id, label: t(`comp.ex.${id}`) }))}
                        />
                      </div>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold">{t("comp.accessory")}</span>
                      <div className="mt-1.5">
                        <Chips label={t("comp.accessory")} value={current.look.accessory} onChange={(v) => setLook({ accessory: v })} options={accessoriesFor(s).map((id) => ({ id, label: t(`comp.acc.${id}`) }))} />
                      </div>
                    </div>
                    {current.look.accessory === "scarf" && (
                      <div>
                        <span className="text-[13px] font-semibold">{t("comp.scarfColour")}</span>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {SCARF_COLOURS.map((c) => (
                            <Swatch key={c} colour={c} label={c} active={current.look.scarfColour === c} onClick={() => setLook({ scarfColour: c })} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={onSave} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[14px] font-semibold text-ivory hover:bg-ink/90">
                      <Check className="h-4 w-4" /> {t("comp.save")}
                    </button>
                    {dirty && (
                      <>
                        <button
                          type="button"
                          onClick={() => setDraft(saved && saved.speciesId === s.id ? { speciesId: s.id, look: saved.look, name: saved.name } : { speciesId: s.id, look: defaultLook(s), name: "" })}
                          className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-ink-2 hover:bg-sand-100"
                        >
                          <RotateCcw className="h-4 w-4" /> {t("comp.reset")}
                        </button>
                        <span className="text-[12px] font-semibold text-terra-600">{t("comp.unsaved")}</span>
                      </>
                    )}
                  </div>
                </div>
                <p className="mt-5 text-[11.5px] leading-relaxed text-ink-3">
                  {t("comp.disclaimer")} {t("comp.sources")}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
