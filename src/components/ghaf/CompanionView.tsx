"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { useHayya, currentUserId } from "@/store/useHayya";
import { animals, animalById, bondFor, companionItems, defaultCompanion, itemById, type AnimalId, type ItemSlot } from "@/data/wildlife";
import { cx } from "@/lib/format";
import { Badge, Progress, pageClass } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { CharmMark, CompanionPortrait, FrameSwatch } from "./CompanionPortrait";
import { useDubaiToday, useGhafProgress } from "./useGhafDay";

const slots: { slot: ItemSlot; title: string; hint: string }[] = [
  { slot: "backdrop", title: "Backdrop", hint: "Where your companion rests." },
  { slot: "frame", title: "Frame", hint: "Woven borders inspired by Emirati crafts." },
  { slot: "charm", title: "Charm", hint: "One small keepsake." },
];

export function CompanionView() {
  const role = useHayya((s) => s.role);
  const userId = currentUserId(role);
  const companion = useHayya((s) => s.companions[userId]);
  const chooseCompanion = useHayya((s) => s.chooseCompanion);
  const setItem = useHayya((s) => s.setCompanionItem);
  const ghaf = useHayya((s) => s.ghaf);
  const progress = useGhafProgress(useDubaiToday());
  const [picked, setPicked] = useState<AnimalId | null>(null);

  const previewId = picked ?? companion?.animalId ?? "oryx";
  const preview = animalById(previewId)!;
  const isCurrent = companion?.animalId === previewId;
  const previewCompanion = companion ? { ...companion, animalId: previewId } : defaultCompanion(previewId, "");
  const bondPoints = ghaf.read.length + ghaf.met.length + progress.submitted * 2;
  const bond = bondFor(bondPoints);

  const choose = () => {
    chooseCompanion(userId, previewId);
    setPicked(null);
    toast(companion ? `${preview.name} is your new companion` : `${preview.name} will walk with you`, "You can change your companion at any time. Your unlocked items stay with you.");
  };

  return (
    <div className={pageClass}>
      <Link href="/ghaf" className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> The Ghaf Tree
      </Link>
      <header className="mt-3 max-w-2xl">
        <h1 className="font-display text-[30px] font-semibold leading-tight sm:text-[38px]">Your wildlife companion</h1>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
        {/* Preview */}
        <section aria-label="Preview" className="lg:sticky lg:top-24 lg:self-start">
          <CompanionPortrait companion={previewCompanion} className="w-full" sizes="(max-width: 1024px) 90vw, 420px" priority />
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold">{preview.name}</h2>
              <span dir="rtl" lang="ar" className="font-display text-xl font-semibold text-ink-2">
                {preview.nameAr}
              </span>
            </div>
            <p className="text-[13px] italic text-ink-3">{preview.scientific}</p>
            <p className="mt-3 text-[15px] text-ink">{preview.personality}</p>
            <dl className="mt-3 space-y-2 text-[14px] text-ink-2">
              <div>
                <dt className="inline font-semibold text-ink">Did you know? </dt>
                <dd className="inline">{preview.fact}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-ink">Habitat: </dt>
                <dd className="inline">{preview.habitat}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-ink">Status: </dt>
                <dd className="inline">{preview.status}</dd>
              </div>
            </dl>
            <div className="mt-4">
              {isCurrent ? (
                <Badge tone="olive" icon={<Check className="h-3 w-3" />}>
                  Your companion
                </Badge>
              ) : (
                <Button onClick={choose} size="lg">
                  {companion ? `Switch to the ${preview.name.toLowerCase()}` : `Choose the ${preview.name.toLowerCase()}`}
                </Button>
              )}
            </div>
          </div>
        </section>

        <div className="space-y-10">
          {/* Species picker */}
          <section>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">Species</h2>
            <div role="radiogroup" aria-label="Choose a species to preview" className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {animals.map((a) => {
                const active = a.id === previewId;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPicked(a.id)}
                    className={cx("group rounded-[20px] border p-2 text-start transition-colors", active ? "border-terra-500 bg-terra-50" : "border-line bg-white hover:border-sand-400")}
                  >
                    <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-b from-sand-50 to-sand-200">
                      <span className="absolute bottom-[9%] left-1/2 h-[7%] w-[64%] -translate-x-1/2 rounded-[50%] bg-black/15 blur-sm" aria-hidden="true" />
                      <span className="absolute inset-x-[8%] bottom-[10%] top-[8%]">
                        <Image src={a.image} alt="" fill sizes="200px" className={cx("object-contain object-bottom", a.facing === "left" && "-scale-x-100")} />
                      </span>
                      {companion?.animalId === a.id && (
                        <span className="absolute start-2 top-2 rounded-full bg-olive-500 px-2 py-0.5 text-[11px] font-semibold text-white">Yours</span>
                      )}
                    </span>
                    <span className="mt-2 block px-1 text-[14px] font-semibold leading-tight">{a.name}</span>
                    <span dir="rtl" lang="ar" className="block px-1 pb-1 text-[13px] text-ink-2">
                      {a.nameAr}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Customise */}
          <section aria-labelledby="customise-h">
            <h2 id="customise-h" className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">
              Customise
            </h2>
            {!companion ? (
              <p className="mt-2 text-[14px] text-ink-2">Choose a companion first.</p>
            ) : (
              <div className="mt-3 space-y-6">
                {slots.map(({ slot, title }) => (
                  <fieldset key={slot}>
                    <legend className="font-semibold">
                      {title}
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {companionItems
                        .filter((i) => i.slot === slot)
                        .map((item) => {
                          const unlocked = item.isUnlocked(progress);
                          const selected = companion[slot] === item.id;
                          const [have, need] = item.progress(progress);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={!unlocked}
                              aria-pressed={selected}
                              onClick={() => setItem(userId, slot, item.id)}
                              className={cx(
                                "flex flex-col rounded-2xl border p-2 text-start",
                                selected ? "border-terra-500 bg-terra-50" : "border-line bg-white",
                                unlocked ? "hover:border-sand-400" : "cursor-not-allowed bg-sand-50",
                              )}
                            >
                              <span className="relative block h-14 overflow-hidden rounded-xl bg-sand-100">
                                {item.image && <Image src={item.image} alt="" fill sizes="160px" className={cx("object-cover", !unlocked && "opacity-40 grayscale")} />}
                                {slot === "frame" && <FrameSwatch id={item.id} className={cx("absolute inset-2", !unlocked && "opacity-40")} />}
                                {slot === "charm" && (
                                  <span className={cx("absolute inset-0 grid place-items-center", !unlocked && "opacity-40")}>
                                    {item.id === "ch-none" ? <span className="text-[12px] text-ink-3">None</span> : <CharmMark id={item.id} className="h-8 w-8" />}
                                  </span>
                                )}
                                {!unlocked && (
                                  <span className="absolute end-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white">
                                    <Lock className="h-3 w-3" />
                                  </span>
                                )}
                              </span>
                              <span className="mt-1.5 text-[13px] font-semibold leading-tight">{item.name}</span>
                              <span dir="rtl" lang="ar" className="text-[12px] text-ink-3">
                                {item.nameAr}
                              </span>
                              {!unlocked && (
                                <span className="mt-1 text-[11.5px] leading-snug text-ink-2">
                                  {item.unlock} ({have}/{need})
                                </span>
                              )}
                            </button>
                          );
                        })}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
          </section>

          {/* Bond */}
          {companion && (
            <section className="rounded-[24px] border border-line bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold">Bond: {bond.current.name}</h2>
                <span className="text-[13px] text-ink-3">
                  Level {bond.index + 1} · {bondPoints} points
                </span>
              </div>
              <Progress className="mt-3" value={bond.progress} tone="olive" label={`Bond progress ${Math.round(bond.progress * 100)}%`} />
              <p className="mt-2 text-[13px] text-ink-2">
                {bond.next ? `${bond.next.min - bondPoints} more to reach ${bond.next.name}. ` : ""}Points come from stories read ({ghaf.read.length}), species met ({ghaf.met.length}) and memories shared ({progress.submitted}, worth 2 each).
              </p>
              <p className="mt-1 text-[13px] text-ink-3">
                Unlocked items: {companionItems.filter((i) => i.isUnlocked(progress)).length} of {companionItems.length}. Current look: {itemById(companion.backdrop)?.name}, {itemById(companion.frame)?.name.toLowerCase()} frame
                {companion.charm !== "ch-none" ? `, ${itemById(companion.charm)?.name.toLowerCase()} charm` : ""}.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
