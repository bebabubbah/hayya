"use client";

import { BookOpen, Handshake, ImageOff, Languages, ScrollText, ShoppingBasket } from "lucide-react";
import { branchOf, publicName, type Availability, type Contribution, type ContributionStatus, type MediaRef, type ShareCategory } from "@/data/sharing";
import { useMediaSrc } from "@/lib/media";
import { tx, useT } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { Photo } from "@/components/ui/Photo";
import { DemoTag } from "@/components/ui/trust";

const ICONS = { book: BookOpen, basket: ShoppingBasket, hands: Handshake, scroll: ScrollText } as const;

export function BranchIcon({ cat, className }: { cat: ShareCategory; className?: string }) {
  const I = ICONS[branchOf(cat).icon];
  return <I className={className} aria-hidden />;
}

/** Category label with its branch tint. */
export function BranchTag({ cat, className }: { cat: ShareCategory; className?: string }) {
  const { t } = useT();
  const b = branchOf(cat);
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold", className)} style={{ background: `${b.tint}2e`, color: "#3d3a2a" }}>
      <BranchIcon cat={cat} className="h-3.5 w-3.5" />
      {t(b.label)}
    </span>
  );
}

const availTone: Record<Availability, string> = {
  Available: "bg-olive-50 text-olive-600",
  "Interest received": "bg-saffron-50 text-[#8a6416]",
  Completed: "bg-sand-100 text-ink-2",
  Archived: "bg-sand-100 text-ink-3",
};

export function AvailabilityPill({ a, className }: { a: Availability; className?: string }) {
  const { t } = useT();
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold", availTone[a], className)}>{t(`avail.${a}`)}</span>;
}

/** Which language a contribution was written in. Content is never machine-translated. */
export function LangTag({ lang, className }: { lang: "en" | "ar"; className?: string }) {
  const { t } = useT();
  return (
    <span className={cx("inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-3", className)} title={t("share.originalNote")}>
      <Languages className="h-3.5 w-3.5" aria-hidden />
      {t("share.writtenIn", { lang: t(lang === "ar" ? "lang.ar" : "lang.en") })}
    </span>
  );
}

export function SampleTag({ className }: { className?: string }) {
  const { t } = useT();
  return <DemoTag className={className} label={t("common.sample")} />;
}

/** The name shown to the public, respecting the contributor's identity choice and consent. */
export function useDisplayName() {
  const { t } = useT();
  return (c: Contribution) => tx(publicName(c)) || t("share.anonymous");
}

/** Text written by a person, in its own language and direction. */
export function UserText({ lang, as: Tag = "p", className, children }: { lang: "en" | "ar"; as?: "p" | "h3" | "h2" | "span"; className?: string; children: React.ReactNode }) {
  return (
    <Tag lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={cx("user-text", lang === "ar" && "text-start", className)}>
      {children}
    </Tag>
  );
}

/** A contribution's photo from /public, a data URL or this device's IndexedDB. */
export function MediaPhoto({ media, alt, className, sizes }: { media: MediaRef; alt: string; className?: string; sizes?: string }) {
  const { t } = useT();
  const src = useMediaSrc(media.src);
  return (
    <div className={cx("relative overflow-hidden bg-sand-100", className)}>
      {src === "missing" ? (
        <div className="absolute inset-0 grid place-items-center p-3 text-center text-[12px] text-ink-3">
          <span>
            <ImageOff className="mx-auto mb-1 h-5 w-5" aria-hidden />
            {t("share.photoMissing")}
          </span>
        </div>
      ) : src ? (
        <Photo src={src} alt={alt} sizes={sizes} />
      ) : (
        <div className="absolute inset-0 animate-pulse bg-sand-100" />
      )}
    </div>
  );
}

export function MediaAudio({ media, label }: { media: MediaRef; label: string }) {
  const src = useMediaSrc(media.src);
  if (!src || src === "missing") return null;
  return (
    <div>
      <p className="mb-1 text-[12.5px] font-semibold text-ink-2">{label}</p>
      <audio controls preload="none" src={src} className="w-full" />
    </div>
  );
}

const modTone: Record<ContributionStatus, string> = {
  Pending: "bg-sand-100 text-ink-2",
  "Needs review": "bg-saffron-50 text-[#8a6416]",
  Approved: "bg-olive-50 text-olive-600",
  Rejected: "bg-red-50 text-red-700",
  Archived: "bg-sand-100 text-ink-3",
};

/** Moderation status, translated. */
export function ModStatus({ s, className }: { s: ContributionStatus; className?: string }) {
  const { t } = useT();
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold", modTone[s], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {t(`status.${s}`)}
    </span>
  );
}
