"use client";

import Image from "next/image";
import { CalendarDays, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/primitives";
import { DemoTag } from "@/components/ui/trust";
import { LinkButton } from "@/components/ui/Button";
import { CATEGORY_AR, displayAuthor, type GhafMemory, type GhafStory } from "@/data/ghaf";
import type { Animal } from "@/data/wildlife";
import { placeById } from "@/data/places";
import { useHayya } from "@/store/useHayya";
import { fmtDateLong } from "@/lib/format";
import { GhafLeaf } from "./GhafLeaf";
import { isArNow, tx, txOther } from "@/lib/i18n";

export function VerificationTag({ fictional }: { fictional: boolean }) {
  return fictional ? (
    <DemoTag label="Fictional demo story" />
  ) : (
    <Badge tone="olive" icon={<ShieldCheck className="h-3 w-3" />}>
      {tx("Documented facts")}
    </Badge>
  );
}

export function StoryDialog({ story, day, isToday, onClose }: { story: GhafStory | null; day?: string | null; isToday?: boolean; onClose: () => void }) {
  const events = useHayya((s) => s.events);
  if (!story) return null;
  const places = (story.related.places ?? []).map((id) => placeById(id)).filter((p): p is NonNullable<typeof p> => !!p);
  const evs = (story.related.events ?? []).map((id) => events.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && e.status === "Published");

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-start gap-2">
          <GhafLeaf className="mt-0.5 h-6 w-6 shrink-0" />
          <span>{tx(story.title)}</span>
        </span>
      }
      description={
        <span className="flex flex-wrap items-center gap-1.5">
          {isToday ? <Badge tone="terra">{tx("Today's leaf")}</Badge> : day ? <Badge icon={<CalendarDays className="h-3 w-3" />}>{tx("Fell")} {fmtDateLong(`${day}T12:00:00+04:00`)}</Badge> : null}
          <Badge>
            {tx(story.category)} · <span lang="ar">{CATEGORY_AR[story.category]}</span>
          </Badge>
          <VerificationTag fictional={story.verification === "Fictional demo"} />
        </span>
      }
    >
      <article className="space-y-5">
        <figure>
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-sand-100">
            <Image src={story.image} alt={tx(story.title)} fill sizes="(max-width: 640px) 100vw, 640px" className="object-cover" />
          </div>
          {story.imageNote && <figcaption className="mt-1.5 text-[12px] text-ink-3">{tx(story.imageNote)} {tx("Photo credits on the credits page.")}</figcaption>}
        </figure>

        <p dir="auto" className="font-display text-[22px] font-semibold leading-snug text-ink">
          {txOther(story.title, story.titleAr)}
        </p>

        <div className="space-y-3 text-[15px] leading-relaxed text-ink">
          {isArNow() && story.bodyAr ? <p>{story.bodyAr}</p> : story.body.map((p, i) => <p key={i}>{tx(p)}</p>)}
        </div>

        {story.bodyAr && !isArNow() && (
          <p dir="rtl" lang="ar" className="rounded-2xl bg-sand-50 p-4 text-[15.5px] leading-loose text-ink">
            {story.bodyAr}
          </p>
        )}

        <dl className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          <div>
            <dt className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Why it matters")}</dt>
            <dd className="mt-1 text-[14px] text-ink-2">{tx(story.importance)}</dd>
          </div>
          <div>
            <dt className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Where")}</dt>
            <dd className="mt-1 flex items-start gap-1.5 text-[14px] text-ink-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terra-500" />
              {tx(story.location)}
            </dd>
          </div>
        </dl>

        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Facts")}</h3>
          <ul className="mt-2 space-y-1.5">
            {story.facts.map((f) => (
              <li key={f} className="flex gap-2 text-[14px] text-ink-2">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-olive-500" />
                {tx(f)}
              </li>
            ))}
          </ul>
        </div>

        {(places.length > 0 || evs.length > 0) && (
          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Find it on Hayya")}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {places.map((p) => (
                <LinkButton key={p.id} href={`/map?place=${p.id}`} variant="secondary" size="sm" icon={<MapPin className="h-3.5 w-3.5" />}>
                  {tx(p.name)}
                </LinkButton>
              ))}
              {evs.map((e) => (
                <LinkButton key={e.id} href={`/events/${e.id}`} variant="secondary" size="sm" icon={<CalendarDays className="h-3.5 w-3.5" />}>
                  {tx(e.title)}
                </LinkButton>
              ))}
            </div>
          </div>
        )}

        <p className="text-[12px] text-ink-3">
          <span className="font-semibold">{tx("Sources:")}</span> {story.sources.join(" · ")}
        </p>
      </article>
    </Modal>
  );
}

export function MemoryDialog({ memory, onClose }: { memory: GhafMemory | null; onClose: () => void }) {
  if (!memory) return null;
  const showPhoto = !!memory.image && memory.imagePublic && memory.consent.peopleAgreed && memory.privacy === "Public after review";
  return (
    <Modal
      open
      onClose={onClose}
      title={tx(memory.title)}
      description={
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge>{tx(memory.kind)}</Badge>
          <Badge>{tx(memory.category)}</Badge>
          {memory.fictional && <VerificationTag fictional />}
        </span>
      }
    >
      <div className="space-y-4">
        {showPhoto && (
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-sand-100">
            <Image src={memory.image!} alt={tx(memory.title)} fill sizes="600px" className="object-cover" />
          </div>
        )}
        <p className="whitespace-pre-line text-[15px] leading-relaxed">{tx(memory.body)}</p>
        <p className="text-[13px] text-ink-3">
          {tx("Shared by")} {tx(displayAuthor(memory))} · {fmtDateLong(memory.at)} {tx("· approved by a moderator")}
        </p>
      </div>
    </Modal>
  );
}

export function VisitorDialog({ animal, qa, onClose }: { animal: Animal | null; qa?: boolean; onClose: () => void }) {
  if (!animal) return null;
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={tx(animal.name)}
      description={
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[17px] font-semibold text-ink">
            {txOther(animal.name, animal.nameAr)}
          </span>
          <span className="italic">{animal.scientific}</span>
          {qa && <Badge tone="saffron">{tx("QA date preview")}</Badge>}
        </span>
      }
      footer={
        <LinkButton href="/ghaf/companion" variant="secondary" icon={<Sparkles className="h-4 w-4" />}>
          {tx("Choose your own companion")}
        </LinkButton>
      }
    >
      <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-gradient-to-b from-sand-50 to-sand-200">
            <div className="absolute bottom-[10%] left-1/2 h-[6%] w-[70%] -translate-x-1/2 rounded-[50%] bg-black/20 blur-md" />
            <div className="absolute inset-x-[8%] bottom-[11%] top-[8%]">
              <Image src={animal.image} alt={tx("Photo of a {v0}", { v0: tx(animal.name) })} fill sizes="220px" className="object-contain object-bottom" />
            </div>
          </div>
          <p className="mt-1.5 text-[11.5px] text-ink-3">{tx("Real photo, background removed.")} {tx(animal.photoNote ?? "")} {tx("Credits on the credits page.")}</p>
        </div>
        <dl className="space-y-3 text-[14px]">
          <Row label={tx("Did you know?")} value={tx(animal.fact)} />
          <Row label={tx("Habitat")} value={tx(animal.habitat)} />
          <Row label={tx("Diet")} value={tx(animal.diet)} />
          <Row label={tx("Conservation status")} value={tx("{v0} — global assessment", { v0: tx(animal.status) })} />
          <Row label={tx("Its place in the UAE")} value={tx(animal.uaeLink)} />
        </dl>
      </div>
      <p className="mt-5 text-[12px] text-ink-3">{tx("Watch wild animals from a distance.")}</p>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx(label)}</dt>
      <dd className="mt-0.5 text-ink-2">{value}</dd>
    </div>
  );
}
