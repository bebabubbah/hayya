import { cx } from "@/lib/format";

/**
 * Hayya mark: a low sun resting on a dune crest, inside a rounded tile.
 * The sun doubles as a map pin's dot — "a place, and the people who gather there".
 */
export function Mark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#c2643f" />
      <circle cx="20" cy="18" r="6.2" fill="#fbf7f0" />
      <path d="M4 29.5c5.5-5.2 10.6-6.8 16-6.8s10.5 1.6 16 6.8V36H4z" fill="#a8512f" />
      <path d="M4 31.5c6-4 11-5.3 16-5.3s10 1.3 16 5.3" stroke="#f4dccd" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className, tone = "ink" }: { className?: string; tone?: "ink" | "light" }) {
  return (
    <span className={cx("font-display text-[26px] font-semibold leading-none tracking-tight", tone === "ink" ? "text-ink" : "text-ivory", className)}>
      hayya<span className="text-terra-500">.</span>
    </span>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={compact ? 30 : 36} />
      <Wordmark className={compact ? "text-[22px]" : undefined} />
    </span>
  );
}
