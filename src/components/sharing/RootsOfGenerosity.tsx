"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Pause, Plus, Volume2 } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { rootsStories, publicName, type RootsStory } from "@/data/sharing";
import { useT, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { pageClass, PageHeader } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { DemoTag } from "@/components/ui/trust";
import { BranchTag, LangTag, MediaAudio, MediaPhoto, SampleTag, UserText } from "./parts";

/** Reads text with the device's own speech voice. Clearly labelled: it is not a recording of the person. */
function useReadAloud() {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setSupported(typeof window !== "undefined" && "speechSynthesis" in window));
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  const hasVoice = (lang: "en" | "ar") => supported && window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang));
  const speak = (id: string, text: string, lang: "en" | "ar") => {
    const ss = window.speechSynthesis;
    ss.cancel();
    if (speaking === id) return setSpeaking(null);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "ar" ? "ar-AE" : "en-GB";
    const v = ss.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    u.rate = 0.95;
    u.onend = u.onerror = () => setSpeaking((s) => (s === id ? null : s));
    setSpeaking(id);
    ss.speak(u);
  };
  return { speaking, supported, hasVoice, speak };
}

export function RootsOfGenerosity() {
  const { t, pick, isAr, lang } = useT();
  const contributions = useHayya((s) => s.contributions);
  const community = useMemo(() => contributions.filter((c) => c.roots && c.status === "Approved" && c.availability !== "Archived"), [contributions]);
  const voice = useReadAloud();
  const [voiceMissing, setVoiceMissing] = useState(false);

  const read = (id: string, text: string, l: "en" | "ar") => {
    if (!voice.hasVoice(l) && voice.speaking !== id) {
      setVoiceMissing(true);
      // most browsers still read with a default voice; let it try
    }
    voice.speak(id, text, l);
  };

  return (
    <div className={cx(pageClass, "pb-16")}>
      <PageHeader
        eyebrow={t("roots.kicker")}
        title={t("roots.title")}
        actions={
          <>
            <LinkButton href="/ghaf/sharing" variant="secondary">
              {t("share.title")}
            </LinkButton>
            <LinkButton href="/ghaf/sharing/new" icon={<Plus className="h-4 w-4" />}>
              {t("roots.nominate")}
            </LinkButton>
          </>
        }
      />
      <p className="mb-6 flex flex-wrap items-center gap-3 text-[11.5px] italic text-ink-3">
        <DemoTag label="Illustrative samples; the people are not real" />
        {voice.supported && <span>{t("roots.voiceNote")}</span>}
      </p>
      {voiceMissing && <p className="mb-4 text-[12.5px] text-ink-3">{t("roots.noVoice")}</p>}

      <ul className="grid gap-6 md:grid-cols-2">
        {rootsStories.map((r) => (
          <li key={r.id}>
            <RootsCard r={r} isAr={isAr} pick={pick} t={t} speaking={voice.speaking === r.id} canRead={voice.supported} onRead={() => read(r.id, [pick(r.name, r.nameAr), pick(r.role, r.roleAr), ...(isAr ? r.storyAr : r.story)].join(". "), lang)} />
          </li>
        ))}
      </ul>

      <section className="mt-12">
        <h2 className="font-display text-[24px] font-semibold">{t("roots.fromCommunity")}</h2>
        {community.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-2">{t("roots.communityEmpty")}</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {community.map((c) => {
              const who = publicName(c) ? tx(publicName(c)) : null;
              return (
                <li key={c.id} className="flex flex-col overflow-hidden rounded-[22px] border border-line bg-white">
                  {c.photo && c.consent.photo && <MediaPhoto media={c.photo} alt="" className="aspect-[16/10] w-full" sizes="400px" />}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <BranchTag cat={c.category} />
                      {c.sample && <SampleTag />}
                    </div>
                    {c.honours && (
                      <UserText lang={c.lang} className="text-[12.5px] font-semibold text-terra-600">
                        {t("roots.honours", { who: c.honours })}
                      </UserText>
                    )}
                    <UserText lang={c.lang} as="h3" className="font-display text-[18px] font-semibold leading-snug">
                      {tx(c.title)}
                    </UserText>
                    <UserText lang={c.lang} className="line-clamp-4 text-[13.5px] text-ink-2">
                      {tx(c.description)}
                    </UserText>
                    {c.audio && c.consent.audio && <MediaAudio media={c.audio} label={t("roots.recording")} />}
                    <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[12px] text-ink-3">
                      <span>{who ? t("roots.sharedBy", { name: who }) : t("share.anonymous")}</span>
                      <LangTag lang={c.lang} />
                    </div>
                    <Link href={`/ghaf/sharing?c=${c.id}`} className="text-[13px] font-semibold text-terra-600 hover:underline">
                      {t("roots.open")}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function RootsCard({
  r,
  isAr,
  pick,
  t,
  speaking,
  canRead,
  onRead,
}: {
  r: RootsStory;
  isAr: boolean;
  pick: ReturnType<typeof useT>["pick"];
  t: ReturnType<typeof useT>["t"];
  speaking: boolean;
  canRead: boolean;
  onRead: () => void;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[28px] border border-line bg-white">
      <div className="relative aspect-[16/9] w-full bg-sand-100">
        <Photo src={r.image} alt={pick(r.practice, r.practiceAr)} sizes="(max-width: 768px) 100vw, 600px" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <span className="self-start rounded-md border border-dashed border-sand-400 px-1.5 py-px text-[11px] font-semibold text-ink-3">{t("roots.illustrative")}</span>
        <div>
          <h2 className="font-display text-[24px] font-semibold leading-tight">{pick(r.name, r.nameAr)}</h2>
          <p className="text-[13.5px] text-ink-2">{pick(r.role, r.roleAr)}</p>
        </div>
        <div className={cx("flex flex-col gap-2 text-[14.5px] leading-relaxed text-ink", isAr && "text-[15.5px]")}>
          {(isAr ? r.storyAr : r.story).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="rounded-2xl bg-sand-50 p-3.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-olive-600">{t("roots.passedOn")}</p>
          <p className="mt-0.5 text-[14px]">{pick(r.passedOn, r.passedOnAr)}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11.5px] text-ink-3">{t("roots.photo", { credit: r.credit })}</p>
          {canRead && (
            <Button size="sm" variant="secondary" icon={speaking ? <Pause className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} onClick={onRead} aria-pressed={speaking}>
              {speaking ? t("roots.stop") : t("roots.readAloud")}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
