import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cx, initials } from "@/lib/format";
import { SeeAll } from "./SeeAll";
import { Tx } from "./Tx";

export type Tone = "neutral" | "terra" | "olive" | "sage" | "saffron" | "night" | "red" | "white";

const tones: Record<Tone, string> = {
  neutral: "bg-sand-100 text-ink-2",
  terra: "bg-terra-50 text-terra-700",
  olive: "bg-olive-50 text-olive-600",
  sage: "bg-sage-50 text-sage-500",
  saffron: "bg-saffron-50 text-saffron-500",
  night: "bg-night-500 text-white",
  red: "bg-red-50 text-red-700",
  white: "bg-white/90 text-ink backdrop-blur",
};

export function Badge({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold leading-4", tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export function Chip({ active, icon, children, className, count, ...rest }: { active?: boolean; icon?: ReactNode; count?: number } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-all",
        active ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink-2 hover:border-line-strong hover:text-ink",
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
      {count !== undefined && <span className={cx("text-[11px] tabular-nums", active ? "text-ivory/70" : "text-ink-3")}>{count}</span>}
    </button>
  );
}

export function Card({ className, children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cx("rounded-2xl border border-line bg-white shadow-card", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  href,
  action,
  className,
}: {
  title: ReactNode;
  eyebrow?: string;
  description?: ReactNode;
  href?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("mb-4 flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="font-display text-[24px] font-semibold leading-tight tracking-tight text-ink sm:text-[28px]">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-[12.5px] text-ink-3">{description}</p>}
      </div>
      {action}
      {href && !action && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-terra-600 hover:text-terra-700">
          <SeeAll /> <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function Avatar({ name, color, size = 36, className }: { name: string; color: string; size?: number; className?: string }) {
  return (
    <span
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-white", className)}
      style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Progress({ value, tone = "terra", className, label }: { value: number; tone?: "terra" | "olive" | "saffron" | "night"; className?: string; label?: string }) {
  const color = { terra: "bg-terra-500", olive: "bg-olive-500", saffron: "bg-saffron-400", night: "bg-night-500" }[tone];
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cx("h-2 w-full overflow-hidden rounded-full bg-sand-100", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cx("h-full rounded-full transition-[width] duration-700 ease-out", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ icon, title, body, action, className }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-paper/60 px-6 py-10 text-center", className)}>
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-terra-500 shadow-card">{icon}</div>
      <p className="font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-2">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon, className }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-2xl border border-line bg-white p-4", className)}>
      <div className="flex items-center justify-between text-[12px] font-semibold text-ink-3">
        <Tx>{label}</Tx>
        {icon && <span className="text-ink-3">{icon}</span>}
      </div>
      <div className="mt-1.5 font-display text-[26px] font-semibold leading-none text-ink tabular-nums">{value}</div>
      {hint && <div className="mt-1.5 text-[12px] text-ink-2">{typeof hint === "string" ? <Tx>{hint}</Tx> : hint}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={cx("no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl border border-line bg-paper p-1", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-all",
            value === t.id ? "bg-white text-ink shadow-card" : "text-ink-2 hover:text-ink",
          )}
        >
          <Tx>{t.label}</Tx>
          {t.count !== undefined && <span className="rounded-full bg-sand-100 px-1.5 text-[11px] text-ink-2 tabular-nums">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, description, actions, className }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cx("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="font-display text-[32px] font-semibold leading-[1.05] tracking-tight text-ink sm:text-[42px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[13px] text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export const pageClass = "mx-auto w-full max-w-[1320px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8";
