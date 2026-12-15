"use client";

import Image from "next/image";
import Link from "next/link";
import { useHayya, currentUserId } from "@/store/useHayya";
import { animals } from "@/data/wildlife";
import { speciesById } from "@/data/companions";
import { userById } from "@/data/users";
import { LinkButton } from "@/components/ui/Button";
import { cx } from "@/lib/format";
import { useT, tx } from "@/lib/i18n";
import { LiveStage, PresenceBadge } from "@/components/companion/CompanionStudio";
import { GhafLeaf } from "./GhafLeaf";

/** The member's wildlife companion (live 3D, idling) and their Ghaf discoveries, for the profile page. */
export function ProfileCompanion({ className }: { className?: string }) {
  const { t, pick, date } = useT();
  const role = useHayya((s) => s.role);
  const userId = currentUserId(role);
  const companion = useHayya((s) => s.companion3d[userId]);
  const ghaf = useHayya((s) => s.ghaf);
  const s = speciesById(companion?.speciesId);
  const first = tx(userById(userId)?.name).split(" ")[0] ?? "";

  return (
    <section id="companion" className={cx("scroll-mt-24 rounded-[28px] border border-line bg-white p-5 sm:p-6", className)}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {companion && s ? (
          <LiveStage s={s} look={companion.look} className="h-48 w-full shrink-0 sm:h-44 sm:w-52" />
        ) : (
          <div className="grid h-44 w-full shrink-0 place-items-center rounded-[22px] border border-dashed border-sand-400 bg-sand-50 sm:w-52">
            <GhafLeaf className="h-10 w-10 opacity-60" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terra-500">{t("comp.current")}</p>
          {companion && s ? (
            <>
              <p className="mt-1 text-[14px] text-ink-2">
                <span className="block">{t("comp.welcome", { user: first })}</span>
                <span className="block">{t("comp.hello", { name: companion.name })}</span>
              </p>
              <h2 className="font-display text-2xl font-semibold">{tx(companion.name)}</h2>
              <p className="text-[13.5px] text-ink-2">
                {pick(s.name, s.nameAr)} · {t("comp.since", { date: date(companion.createdAt, { day: "numeric", month: "long", year: "numeric" }) })}
              </p>
              <PresenceBadge p={s.presence} className="mt-2" />
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl font-semibold">{t("comp.none")}</h2>
              <p className="text-[13.5px] text-ink-2">{t("comp.noneBody")}</p>
            </>
          )}
          {role === "member" && (
            <div className="mt-4">
              <p className="text-[12.5px] font-semibold text-ink-2">{t("comp.ghafDisc", { read: ghaf.read.length, met: ghaf.met.length, total: animals.length })}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5" aria-label={t("comp.metAria")}>
                {animals.map((a) => {
                  const met = ghaf.met.includes(a.id);
                  return (
                    <span key={a.id} title={met ? pick(a.name, a.nameAr) : t("comp.notMet")} className={cx("relative h-9 w-9 overflow-hidden rounded-full border", met ? "border-olive-400 bg-sand-50" : "border-line bg-sand-50/60")}>
                      <Image src={a.image} alt={met ? a.name : ""} fill sizes="36px" className={cx("object-contain p-0.5", !met && "opacity-25 grayscale")} />
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <LinkButton href="/ghaf/companion" variant={companion ? "secondary" : "primary"}>
            {companion ? t("comp.change") : t("comp.pick")}
          </LinkButton>
          <Link href="/ghaf" className="text-[13px] font-semibold text-terra-600 hover:underline">
            {t("comp.visitGhaf")}
          </Link>
        </div>
      </div>
    </section>
  );
}
