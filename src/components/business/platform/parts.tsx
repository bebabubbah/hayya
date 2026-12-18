"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { BadgeCheck, Check, CircleAlert, Clock, FileText, ImagePlus, Loader2, Store, X } from "lucide-react";
import { STATUS_LABEL, type BusinessStatus, type ChecklistItem } from "@/lib/business";
import { upload, type UploadPurpose } from "@/lib/platform";
import { Photo } from "@/components/ui/Photo";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

const STATUS_TONE: Record<BusinessStatus, string> = {
  draft: "bg-sand-100 text-ink-2",
  submitted: "bg-saffron-50 text-saffron-500",
  under_review: "bg-saffron-50 text-saffron-500",
  approved: "bg-olive-50 text-olive-600",
  changes_requested: "bg-terra-50 text-terra-700",
  rejected: "bg-red-50 text-red-700",
};

export function BusinessStatusBadge({ status, className }: { status: BusinessStatus; className?: string }) {
  const Icon = status === "approved" ? BadgeCheck : status === "changes_requested" || status === "rejected" ? CircleAlert : Clock;
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold", STATUS_TONE[status], className)}>
      <Icon className="h-3.5 w-3.5" /> {tx(STATUS_LABEL[status])}
    </span>
  );
}

/** The onboarding checklist with progress for each section. */
export function Checklist({ items, onPick, current }: { items: ChecklistItem[]; onPick?: (id: ChecklistItem["id"]) => void; current?: string }) {
  const done = items.filter((i) => i.done).length;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-[13px]">
        <span className="font-semibold text-ink">{tx("Your progress")}</span>
        <span className="tabular-nums text-ink-2">
          {done}/{items.length}
        </span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-sand-100" aria-hidden="true">
        <div className="h-full rounded-full bg-olive-500 transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ol className="grid gap-1">
        {items.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              onClick={() => onPick?.(i.id)}
              disabled={!onPick}
              className={cx("flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13.5px] transition-colors disabled:cursor-default", current === i.id ? "bg-white shadow-card" : onPick && "hover:bg-white/70")}
            >
              <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full", i.done ? "bg-olive-500 text-white" : "border-2 border-line-strong")}>{i.done && <Check className="h-3 w-3" strokeWidth={3} />}</span>
              <span className="flex-1 font-medium text-ink">{tx(i.label)}</span>
              <span className={cx("text-[12px] font-semibold tabular-nums", i.done ? "text-olive-600" : "text-ink-3")}>{i.progress ?? (i.done ? tx("Complete") : tx("Incomplete"))}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Upload one picture (logo or cover) or a licence copy. Shows what's there and lets you replace or remove it. */
export function UploadField({
  label,
  value,
  onChange,
  purpose,
  error,
  hint,
  shape = "wide",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  purpose: UploadPurpose;
  error?: string;
  hint?: string;
  shape?: "square" | "wide" | "doc";
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [isPdf, setIsPdf] = useState(false);
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await upload(f, purpose);
      setIsPdf(r.mime === "application/pdf");
      onChange(r.url);
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const box = shape === "square" ? "h-28 w-28" : shape === "doc" ? "h-28 w-full sm:w-56" : "aspect-[3/1] w-full";
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink">{tx(label)}</p>
      <div className={cx("relative overflow-hidden rounded-2xl border-2 border-dashed bg-white", error && !value ? "border-red-300" : "border-line-strong", box)}>
        {value && purpose !== "licence" && <Photo src={value} alt="" />}
        {value && purpose === "licence" && (
          <a href={value} target="_blank" rel="noopener noreferrer" className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-[12.5px] font-semibold text-ink">
            <FileText className="h-7 w-7 text-terra-600" />
            {isPdf ? tx("Licence (PDF) uploaded") : tx("Licence uploaded")}
            <span className="text-[11.5px] font-medium text-ink-3">{tx("Private · open")}</span>
          </a>
        )}
        <label className={cx("absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-1 text-[12.5px] font-semibold text-ink-2 transition-colors hover:bg-sand-50/60", value && "pointer-events-none opacity-0")}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          {busy ? tx("Uploading…") : tx("Upload")}
          <input type="file" className="sr-only" accept={purpose === "licence" ? "application/pdf,image/*" : "image/*"} onChange={onFile} disabled={busy} />
        </label>
      </div>
      {value && (
        <div className="mt-1.5 flex gap-3 text-[12.5px] font-semibold">
          <label className="cursor-pointer text-terra-600 hover:text-terra-700">
            {tx("Replace")}
            <input type="file" className="sr-only" accept={purpose === "licence" ? "application/pdf,image/*" : "image/*"} onChange={onFile} />
          </label>
          <button type="button" className="text-ink-3 hover:text-ink" onClick={() => onChange("")}>
            {tx("Remove")}
          </button>
        </div>
      )}
      {(msg || error) && !value ? <p className="mt-1.5 text-[12px] font-medium text-red-700">{tx(msg || error!)}</p> : hint ? <p className="mt-1.5 text-[12px] text-ink-3">{tx(hint)}</p> : null}
    </div>
  );
}

/** Several product photos: the first one is the cover. */
export function PhotosField({ value, onChange, error }: { value: string[]; onChange: (v: string[]) => void; error?: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6 - value.length);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setMsg("");
    const out = [...value];
    try {
      for (const f of files) out.push((await upload(f, "product")).url);
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      onChange(out);
      setBusy(false);
    }
  };
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink">{tx("Photos")}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((src, i) => (
          <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-sand-100">
            <Photo src={src} alt="" />
            {i === 0 && <span className="absolute start-1.5 top-1.5 rounded-md bg-ink/80 px-1.5 py-0.5 text-[10.5px] font-semibold text-ivory">{tx("Cover")}</span>}
            <button type="button" aria-label={tx("Remove photo")} onClick={() => onChange(value.filter((x) => x !== src))} className="absolute end-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/95 shadow">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {value.length < 6 && (
          <label className={cx("flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed bg-white text-[12px] font-semibold text-ink-2 hover:bg-sand-50", error && !value.length ? "border-red-300" : "border-line-strong")}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            {busy ? tx("Uploading…") : tx("Add photo")}
            <input type="file" multiple accept="image/*" className="sr-only" onChange={onFiles} disabled={busy} />
          </label>
        )}
      </div>
      {(msg || (error && !value.length)) && <p className="mt-1.5 text-[12px] font-medium text-red-700">{tx(msg || error!)}</p>}
    </div>
  );
}

/** Section card used across the business screens. */
export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-2xl border border-line bg-white p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[16px] font-semibold text-ink">{tx(title)}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TABS = [
  { href: "/business", label: "Overview" },
  { href: "/business/products", label: "Products" },
  { href: "/business/enquiries", label: "Enquiries" },
  { href: "/business/setup", label: "Business profile" },
];

/** Navigation between the business screens. */
export function BusinessNav({ current, name, logo, status, storeId }: { current: string; name: string; logo: string; status: BusinessStatus; storeId: string }) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line bg-sand-100">{logo ? <Photo src={logo} alt="" /> : <Store className="m-3 h-6 w-6 text-ink-3" />}</div>
        <div className="min-w-0 flex-1">
          <h1 className="type-page truncate">{name || tx("Your business")}</h1>
          <div className="mt-1">
            <BusinessStatusBadge status={status} />
          </div>
        </div>
        <Link href={`/market/store/${storeId}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-white px-3.5 text-[13.5px] font-semibold text-ink hover:bg-sand-50">
          <Store className="h-4 w-4" /> {status === "approved" ? tx("View storefront") : tx("Preview storefront")}
        </Link>
      </div>
      <nav className="no-scrollbar -mx-1 mt-5 flex gap-1 overflow-x-auto border-b border-line px-1" aria-label={tx("Business")}>
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={current === t.href ? "page" : undefined}
            className={cx("-mb-px shrink-0 border-b-2 px-3 py-2.5 text-[14px] font-semibold transition-colors", current === t.href ? "border-terra-500 text-ink" : "border-transparent text-ink-2 hover:text-ink")}
          >
            {tx(t.label)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
