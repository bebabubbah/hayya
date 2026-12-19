"use client";

import { DemoListingReview } from "./DemoModeration";
import { useModMode } from "./kit";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ChevronLeft, FileText, Lock } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { STATUS_LABEL, type AdminAction, type ChecklistItem } from "@/lib/business";
import type { MyBusiness } from "@/components/business/platform/useMyBusiness";
import { BusinessStatusBadge, Checklist, Panel } from "@/components/business/platform/parts";
import { priceLabel } from "@/components/business/platform/ProductManager";
import { Button, LinkButton } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Photo } from "@/components/ui/Photo";
import { pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { DocumentList, type ReviewDocument } from "./DocumentList";

type Detail = Omit<MyBusiness, "blockers"> & { owner: { name: string; email: string; created_at: string }; checklist: ChecklistItem[]; documents: { files: ReviewDocument[]; missing: { usedAs: string; url: string }[] } };

/** One business application, with its private verification details, for an administrator to decide on. */
function ServerApplicationReview() {
  const { id } = useParams<{ id: string }>();
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const loadMe = useAccount((s) => s.load);
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void loadMe();
  }, [loadMe]);
  const load = useCallback(() => {
    api<Detail>(`/api/admin/businesses/${id}`)
      .then(setD)
      .catch((e) => setErr((e as Error).message));
  }, [id]);
  useEffect(() => {
    if (account?.isAdmin) load();
  }, [account, load]);

  if (status === "ready" && !account?.isAdmin)
    return (
      <div className={pageClass}>
        <p className="rounded-2xl bg-sand-50 p-5 text-[14px] text-ink-2">{tx("Only Hayya administrators can review applications.")}</p>
      </div>
    );
  if (err)
    return (
      <div className={pageClass}>
        <p className="rounded-2xl bg-red-50 p-5 text-[14px] text-red-700">{tx(err)}</p>
      </div>
    );
  if (!d)
    return (
      <div className={pageClass}>
        <div className="skeleton h-80 rounded-2xl" />
      </div>
    );
  const b = d.business;
  const p = b.profile;
  const v = b.verification;
  const act = async (action: AdminAction) => {
    setBusy(true);
    try {
      await api(`/api/admin/businesses/${id}`, { body: { action, note } });
      toast(tx("Saved"), tx(STATUS_LABEL[(action === "start_review" ? "under_review" : action === "approve" ? "approved" : action === "request_changes" ? "changes_requested" : "rejected")]));
      setNote("");
      load();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setBusy(false);
    }
  };
  const can = (s: string[]) => s.includes(b.status);

  return (
    <div className={cx(pageClass, "pb-24")}>
      <Link href="/admin/businesses" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Business applications")}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative h-14 w-14 overflow-hidden rounded-xl bg-sand-100">{p.logo && <Photo src={p.logo} alt="" />}</div>
        <div className="min-w-0 flex-1">
          <h1 className="type-page">{p.name}</h1>
          <BusinessStatusBadge status={b.status} className="mt-1" />
        </div>
        <LinkButton href={`/market/store/${b.id}`} variant="secondary">
          {tx("Preview storefront")}
        </LinkButton>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Business">
            {p.cover && (
              <div className="relative mb-4 aspect-[3/1] overflow-hidden rounded-xl bg-sand-100">
                <Photo src={p.cover} alt="" />
              </div>
            )}
            <dl className="grid gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-[170px_1fr]">
              <dt className="text-ink-3">{tx("Category")}</dt>
              <dd>{tx(p.category)}</dd>
              <dt className="text-ink-3">{tx("Description")}</dt>
              <dd className="user-text whitespace-pre-line">{p.description}</dd>
              <dt className="text-ink-3">{tx("Email / phone")}</dt>
              <dd dir="ltr" className="text-start">
                {p.email} · {p.phone}
              </dd>
              <dt className="text-ink-3">{tx("Website")}</dt>
              <dd>{p.website || "—"}</dd>
              <dt className="text-ink-3">{tx("Address")}</dt>
              <dd>
                {p.address} · {tx(p.area)}, {tx(p.emirate)}
                {p.coords && (
                  <a className="ms-2 font-semibold text-terra-600" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.coords[0]}&mlon=${p.coords[1]}#map=17/${p.coords[0]}/${p.coords[1]}`}>
                    {tx("Check pin")}
                  </a>
                )}
              </dd>
              <dt className="text-ink-3">{tx("Account")}</dt>
              <dd>
                {d.owner.name} · {d.owner.email}
              </dd>
            </dl>
          </Panel>

          <Panel title="Verification (private)">
            <p className="mb-3 flex items-center gap-1.5 text-[12.5px] text-ink-3">
              <Lock className="h-3.5 w-3.5" /> {tx("Never shown publicly.")}
            </p>
            <dl className="grid gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-[170px_1fr]">
              <dt className="text-ink-3">{tx("Trade licence number")}</dt>
              <dd dir="ltr" className="text-start">
                {v.licenceNumber || "—"}
              </dd>
              <dt className="text-ink-3">{tx("Issued by")}</dt>
              <dd>
                {tx(v.authority)} · {tx(v.issuingEmirate)}
              </dd>
              <dt className="text-ink-3">{tx("Licence copy")}</dt>
              <dd>
                {v.licenceFile ? (
                  <a href={v.licenceFile} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-terra-600">
                    <FileText className="h-4 w-4" /> {tx("Open licence")}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
              <dt className="text-ink-3">{tx("Contact for verification")}</dt>
              <dd>
                {v.contactName} · <span dir="ltr">{v.contactPhone}</span> · {v.contactEmail}
              </dd>
              <dt className="text-ink-3">{tx("Business terms")}</dt>
              <dd>{v.termsAccepted ? tx("Accepted") : tx("Not accepted")}</dd>
            </dl>
          </Panel>

          <Panel title={tx("Documents ({v0})", { v0: d.documents.files.length })}>
            <DocumentList files={d.documents.files} missing={d.documents.missing} />
          </Panel>

          <Panel title={tx("Products ({v0})", { v0: d.products.length })}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {d.products.map((x) => (
                <li key={x.id} className="flex gap-3 rounded-xl border border-line p-2.5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-sand-100">{x.images[0] && <Photo src={x.images[0]} alt="" />}</div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold">{x.name}</p>
                    <p className="text-[12.5px] text-ink-2">
                      {tx(x.category)} · {priceLabel(x)} · {x.images.length} {tx("photos")}
                    </p>
                    <p className="line-clamp-2 text-[12.5px] text-ink-3">{x.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid gap-5 self-start lg:sticky lg:top-24">
          <Panel title="Decision">
            <Checklist items={d.checklist} />
            <Textarea className="mt-4" label="Note to the business" rows={3} value={note} onChange={(e) => setNote(e.target.value)} hint="Required when asking for changes or declining. Say what to fix next." />
            <div className="mt-3 grid gap-2">
              {can(["submitted"]) && (
                <Button variant="secondary" disabled={busy} onClick={() => act("start_review")}>
                  {tx("Start review")}
                </Button>
              )}
              {can(["submitted", "under_review"]) && (
                <Button variant="olive" disabled={busy || d.checklist.some((c) => !c.done)} onClick={() => act("approve")}>
                  {tx("Approve business")}
                </Button>
              )}
              {can(["submitted", "under_review", "approved"]) && (
                <Button variant="secondary" disabled={busy || note.trim().length < 5} onClick={() => act("request_changes")}>
                  {tx("Request changes")}
                </Button>
              )}
              {can(["submitted", "under_review", "approved"]) && (
                <Button variant="danger" disabled={busy || note.trim().length < 5} onClick={() => act("reject")}>
                  {b.status === "approved" ? tx("Take down storefront") : tx("Decline")}
                </Button>
              )}
            </div>
          </Panel>
          <Panel title="History">
            <ol className="grid gap-2 text-[13px]">
              {[...b.history].reverse().map((h, i) => (
                <li key={i}>
                  <span className="font-semibold">{tx(STATUS_LABEL[h.status])}</span>
                  <span className="text-ink-3"> · {h.by === "admin" ? tx("Reviewer") : tx("Business")} · {timeAgo(h.at)}</span>
                  {h.note && <p className="user-text text-ink-2">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function ApplicationReview() {
  const mode = useModMode();
  return mode === "demo" ? <DemoListingReview /> : <ServerApplicationReview />;
}
