"use client";

import { useMemo, useState } from "react";
import { Check, UserCheck, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { emirateOfArea } from "@/data/uae";
import { NOTE_MAX, type OrganiserRequest } from "@/lib/organisers";
import { timeAgo } from "@/lib/format";
import { Avatar, Badge, EmptyState, SectionHeader } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { userById } from "@/data/users";
import { tx } from "@/lib/i18n";

/** People asking to organise events. Approving lets them submit events; declining can carry a short reason. */
export function OrganiserRequests() {
  const requests = useHayya((s) => s.organiserRequests);
  const review = useHayya((s) => s.reviewOrganiser);
  const [declining, setDeclining] = useState<OrganiserRequest | null>(null);
  const [note, setNote] = useState("");

  const pending = useMemo(() => requests.filter((r) => r.status === "Pending").sort((a, b) => a.at.localeCompare(b.at)), [requests]);
  const decided = useMemo(() => requests.filter((r) => r.status !== "Pending").sort((a, b) => (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? "")).slice(0, 6), [requests]);

  const decide = (r: OrganiserRequest, status: "Approved" | "Declined", why?: string) => {
    if (!review(r.id, status, why)) return toast(tx("Couldn't update the request"), undefined, "info");
    toast(status === "Approved" ? tx("{v0} can now organise events", { v0: r.name.split(" ")[0] }) : tx("Request declined"));
  };

  return (
    <section id="organisers" className="mt-6 scroll-mt-32">
      <SectionHeader title={tx("Organiser requests")} description={tx("Approved organisers can submit events. Members can plan without approval.")} />
      {pending.length === 0 ? (
        <EmptyState icon={<UserCheck className="h-6 w-6" />} title={tx("No requests waiting")} body={tx("New requests show here when someone asks to organise.")} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pending.map((r) => (
            <article key={r.id} className="rounded-3xl border border-line bg-white p-4 shadow-card">
              <div className="flex items-start gap-3">
                <Avatar name={r.name} color={userById(r.userId)?.color ?? "#c2643f"} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{r.name}</p>
                  <p className="text-[12.5px] text-ink-3">
                    {tx(r.area)}{emirateOfArea(r.area) && emirateOfArea(r.area) !== r.area ? ` · ${tx(emirateOfArea(r.area)!)}` : ""} · {timeAgo(r.at)}
                  </p>
                </div>
              </div>
              <p className="mt-3 rounded-2xl bg-sand-50 p-3 text-[13.5px] text-ink-2">“{r.about}”</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="olive" icon={<Check className="h-4 w-4" />} onClick={() => decide(r, "Approved")}>
                  {tx("Approve")}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<X className="h-4 w-4" />}
                  onClick={() => {
                    setNote("");
                    setDeclining(r);
                  }}
                >
                  {tx("Decline")}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {decided.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
          {decided.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
              <span className="min-w-0 truncate">
                {r.name} <span className="text-ink-3">· {tx(r.area)}</span>
              </span>
              <Badge tone={r.status === "Approved" ? "olive" : "red"}>{tx(r.status)}</Badge>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!declining} onClose={() => setDeclining(null)} title={tx("Decline request")} size="md">
        <div className="grid gap-3">
          <Textarea label="Reason (optional, shown to them)" rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tx("e.g. Tell us a bit more about where and when.")} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeclining(null)}>
              {tx("Cancel")}
            </Button>
            <Button
              variant="dark"
              onClick={() => {
                if (declining) decide(declining, "Declined", note);
                setDeclining(null);
              }}
            >
              {tx("Decline")}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
