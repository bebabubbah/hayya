"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Lock, PenLine, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { displayAuthor, type GhafMemory, type MemoryStatus } from "@/data/ghaf";
import { cx, timeAgo } from "@/lib/format";
import { Badge, EmptyState, SectionHeader } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { DemoTag, StatusPill } from "@/components/ui/trust";
import { Photo } from "@/components/ui/Photo";
import { toast } from "@/components/ui/Toast";
import { GhafLeaf } from "./GhafLeaf";
import { tx } from "@/lib/i18n";

/** Simple rule-based checks to help the moderator. A person always decides. */
function checks(m: GhafMemory) {
  const text = `${m.title} ${m.body}`;
  const out: string[] = [];
  if (/(\+?971|\b05\d)[\s-]?\d{2,3}[\s-]?\d{3,4}/.test(text)) out.push("Looks like it contains a phone number.");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) out.push("Contains an email address.");
  if (/\b(nest|nesting|coordinates|exact location|burrow)\b/i.test(text)) out.push("May reveal the location of sensitive wildlife.");
  if (m.image && !m.consent.peopleAgreed) out.push("Photo: the sender has not confirmed that people pictured agreed. Don't publish the photo.");
  if (!m.consent.noPrivateInfo) out.push("Sender did not confirm the post is free of private information.");
  return out;
}

export function MemoryModeration() {
  const memories = useHayya((s) => s.memories);
  const moderate = useHayya((s) => s.moderateMemory);
  const queue = useMemo(() => memories.filter((m) => m.status === "Pending review"), [memories]);
  const decided = useMemo(() => memories.filter((m) => m.status !== "Pending review").slice(0, 6), [memories]);
  const [noteFor, setNoteFor] = useState<{ id: string; status: MemoryStatus } | null>(null);
  const [note, setNote] = useState("");

  const decide = (m: GhafMemory, status: MemoryStatus, n?: string) => {
    moderate(m.id, status, n);
    setNoteFor(null);
    setNote("");
    toast(status === "Approved" ? "Memory approved" : status === "Needs changes" ? "Sent back for changes" : "Memory rejected", m.title, status === "Approved" ? "success" : "info");
  };

  return (
    <section id="memories" className="mt-12 scroll-mt-32">
      <SectionHeader
        title={tx("Ghaf tree memories")}
      />
      {queue.length === 0 ? (
        <EmptyState icon={<GhafLeaf className="h-6 w-6" />} title={tx("No memories waiting")} />
      ) : (
        <ul className="space-y-3">
          {queue.map((m) => {
            const flags = checks(m);
            return (
              <li key={m.id} className="rounded-[22px] border border-line bg-white p-4 shadow-card">
                <div className="flex flex-col gap-4 md:flex-row">
                  {m.image && (
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-sand-100 md:w-48">
                      <Photo src={m.image} alt={tx("Photo submitted with \"{v0}\"", { v0: tx(m.title) })} sizes="200px" />
                      <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Lock className="h-3 w-3" /> {m.imagePublic && m.consent.peopleAgreed ? tx("Public if approved") : tx("Moderators only")}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                      <Badge>{tx(m.kind)}</Badge>
                      <Badge>{tx(m.category)}</Badge>
                      <span>
                        {tx("by")} {tx(m.authorName)} {tx("(shown as “")}{tx(displayAuthor(m))}”) · {timeAgo(m.at)}
                      </span>
                      {m.fictional && <DemoTag label="Fictional demo" />}
                    </div>
                    <p className="mt-1.5 font-semibold">{tx(m.title)}</p>
                    <p className="mt-1 whitespace-pre-line text-[14px] text-ink-2">{tx(m.body)}</p>
                    <p className="mt-2 text-[12.5px] text-ink-3">
                      {tx("Visibility:")} {tx(m.privacy)}{tx(". Consent — own words:")} {tx(m.consent.ownWords ? "yes" : "no")}{tx(", people agreed:")} {tx(m.consent.peopleAgreed ? "yes" : "no")}{tx(", no private info:")} {tx(m.consent.noPrivateInfo ? "yes" : "no")}.
                    </p>
                    {flags.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {flags.map((f) => (
                          <li key={f} className="flex items-start gap-1.5 text-[13px] font-medium text-terra-700">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {tx(f)}
                          </li>
                        ))}
                      </ul>
                    )}
                    {noteFor?.id === m.id ? (
                      <div className="mt-3 space-y-2">
                        <Textarea
                          label={noteFor.status === "Rejected" ? tx("Reason (shown to the sender)") : tx("What should they change?")}
                          rows={2}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" variant={noteFor.status === "Rejected" ? "danger" : "primary"} disabled={note.trim().length < 5} onClick={() => decide(m, noteFor.status, note.trim())}>
                            {noteFor.status === "Rejected" ? tx("Reject") : tx("Send back")}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setNoteFor(null)}>
                            {tx("Cancel")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" variant="olive" icon={<Check className="h-3.5 w-3.5" />} onClick={() => decide(m, "Approved")}>
                          {tx("Approve")}
                        </Button>
                        <Button size="sm" variant="secondary" icon={<PenLine className="h-3.5 w-3.5" />} onClick={() => { setNote(""); setNoteFor({ id: m.id, status: "Needs changes" }); }}>
                          {tx("Needs changes")}
                        </Button>
                        <Button size="sm" variant="danger" icon={<X className="h-3.5 w-3.5" />} onClick={() => { setNote(""); setNoteFor({ id: m.id, status: "Rejected" }); }}>
                          {tx("Reject")}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {decided.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-3">{tx("Recently decided")}</h3>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-white">
            {decided.map((m) => (
              <li key={m.id} className={cx("flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13.5px]")}>
                <span className="min-w-0 flex-1 truncate">{tx(m.title)}</span>
                <StatusPill status={m.status} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
