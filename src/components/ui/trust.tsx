import { BadgeCheck, MapPinned, ShieldCheck, Sparkles, Users } from "lucide-react";
import type { AISource, EventStatus, ModerationStatus, Provenance, TrustLevel } from "@/lib/types";
import { Badge, type Tone } from "./primitives";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** Tells the viewer exactly where an AI-looking output came from. */
export function AIBadge({ source, model, className }: { source: AISource; model?: string; className?: string }) {
  if (source === "live")
    return (
      <Badge tone="olive" icon={<Sparkles className="h-3 w-3" />} className={className}>
        {tx("Live AI")}{model ? ` · ${model}` : ""}
      </Badge>
    );
  // demo engine or seeded: not an AI model, so just the demo marker
  return <DemoTag className={className} label={source === "demo" ? "Suggested by local rules, not an AI model" : "Seeded suggestion"} />;
}

export function TrustBadge({ trust, className }: { trust: TrustLevel; className?: string }) {
  if (trust === "Officially verified")
    return (
      <Badge tone="olive" icon={<ShieldCheck className="h-3 w-3" />} className={className}>
        {tx("Officially verified")}
      </Badge>
    );
  if (trust === "Community confirmed")
    return (
      <Badge tone="sage" icon={<BadgeCheck className="h-3 w-3" />} className={className}>
        {tx("Community confirmed")}
      </Badge>
    );
  return (
    <Badge tone="neutral" icon={<Users className="h-3 w-3" />} className={className}>
      {tx("Community submitted")}
    </Badge>
  );
}

const statusTone: Record<EventStatus | ModerationStatus | string, Tone> = {
  Draft: "neutral",
  "Pending review": "saffron",
  Approved: "olive",
  Published: "olive",
  Rejected: "red",
  Completed: "night",
  Sent: "saffron",
  Viewed: "saffron",
  Accepted: "olive",
  Declined: "red",
  Countered: "terra",
  "Needs changes": "terra",
  Suggested: "neutral",
  Saved: "terra",
  New: "terra",
  Replied: "neutral",
  Confirmed: "olive",
  Closed: "neutral",
  Open: "saffron",
  Resolved: "olive",
  Dismissed: "neutral",
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={statusTone[status] ?? "neutral"} className={className}>
      <span className={cx("h-1.5 w-1.5 rounded-full bg-current opacity-70")} />
      {tx(status)}
    </Badge>
  );
}

export function ProvenanceTag({ provenance, approximate, className }: { provenance: Provenance; approximate?: boolean; className?: string }) {
  if (provenance === "landmark")
    return (
      <Badge tone="white" icon={<MapPinned className="h-3 w-3" />} className={className}>
        {tx("Public landmark")}
      </Badge>
    );
  return <DemoTag pill className={className} label={approximate ? "Demo data · approx. pin" : "Demo data"} />;
}

/** The one demo marker used across the app: a small italic "Demo". The label is kept as a hover title. `pill` adds a light backing for use on photos.
 * Hidden for now: the owner wants the demo to read as a finished app. Flip SHOW_DEMO_TAGS to bring the markers back. */
const SHOW_DEMO_TAGS = false;
export function DemoTag({ className, label, pill }: { className?: string; label?: string; pill?: boolean }) {
  if (!SHOW_DEMO_TAGS) return null;
  return (
    <span className={cx("text-[11px] font-normal italic text-ink-3", pill && "rounded-full bg-white/90 px-2 py-0.5 text-ink-2", className)} title={label ? tx(label) : undefined}>
      {tx("Demo")}
    </span>
  );
}
