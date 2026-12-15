"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Archive, Check, Lock, RotateCcw, X } from "lucide-react";
import { useHayya, currentUserId } from "@/store/useHayya";
import { userById } from "@/data/users";
import { type Contribution, type ContributionStatus } from "@/data/sharing";
import { useT, type Key, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { Chip, EmptyState, SectionHeader } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { BranchTag, LangTag, MediaAudio, MediaPhoto, ModStatus, SampleTag, UserText } from "./parts";

type View = "queue" | "Approved" | "Rejected" | "Archived";

/** Moderator queue for Sharing Circle contributions. Automatic flags only help; a person decides. */
export function SharingModeration() {
  const { t } = useT();
  const contributions = useHayya((s) => s.contributions);
  const [view, setView] = useState<View>("queue");
  const list = useMemo(
    () => contributions.filter((c) => (view === "queue" ? c.status === "Pending" || c.status === "Needs review" : c.status === view)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [contributions, view],
  );
  const n = (v: View) => contributions.filter((c) => (v === "queue" ? c.status === "Pending" || c.status === "Needs review" : c.status === v)).length;

  return (
    <section id="sharing" className="mt-12 scroll-mt-32">
      <SectionHeader title={t("mod.title")} />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["queue", "Approved", "Rejected", "Archived"] as View[]).map((v) => (
          <Chip key={v} active={view === v} onClick={() => setView(v)} count={n(v)}>
            {v === "queue" ? `${t("status.Pending")} · ${t("status.Needs review")}` : t(`status.${v}`)}
          </Chip>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<Check className="h-6 w-6" />} title={t("mod.empty")} />
      ) : (
        <ul className="space-y-3">
          {list.slice(0, view === "queue" ? 50 : 12).map((c) => (
            <ModItem key={c.id} c={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ModItem({ c }: { c: Contribution }) {
  const { t, date } = useT();
  const role = useHayya((s) => s.role);
  const log = useHayya((s) => s.moderationLog);
  const moderate = useHayya((s) => s.moderateContribution);
  const [note, setNote] = useState(c.moderatorNote ?? "");
  const reviewer = userById(currentUserId(role))?.name ?? "Moderator";
  const history = log.filter((l) => l.contributionId === c.id);
  const when = (iso: string) => date(iso, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const decide = (d: ContributionStatus) => {
    moderate(c.id, d, reviewer, note.trim() || undefined);
    toast(t("mod.done"), `${tx(c.title)} · ${t(`status.${d}`)}`, d === "Approved" ? "success" : "info");
  };
  const yes = (b: boolean) => (b ? t("mod.yes") : t("mod.no"));

  return (
    <li className="rounded-[22px] border border-line bg-white p-4 shadow-card">
      <div className="flex flex-col gap-4 md:flex-row">
        {c.photo && <MediaPhoto media={c.photo} alt="" className="h-36 w-full shrink-0 rounded-2xl md:w-48" sizes="200px" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <BranchTag cat={c.category} />
            <ModStatus s={c.status} />
            {c.sample && <SampleTag />}
            <LangTag lang={c.lang} className="ms-1" />
            <span className="text-[12px] text-ink-3">· {t("mod.submitted", { date: when(c.submittedAt) })}</span>
          </div>
          <UserText lang={c.lang} as="h3" className="mt-1.5 font-display text-[18px] font-semibold leading-snug">
            {tx(c.title)}
          </UserText>
          <UserText lang={c.lang} className="mt-1 whitespace-pre-line text-[14px] text-ink-2">
            {tx(c.description)}
          </UserText>
          {c.audio && <div className="mt-2 max-w-md"><MediaAudio media={c.audio} label={t("share.listen")} /></div>}

          {/* automatic flags */}
          <div className="mt-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-3">{t("mod.flags")}</p>
            {c.flags.length ? (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {c.flags.map((f) => (
                  <li key={f} className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[12px] font-semibold", f === "media" || f === "history" ? "bg-sand-100 text-ink-2" : "bg-saffron-50 text-[#8a6416]")}>
                    <AlertTriangle className="h-3 w-3" aria-hidden />
                    {t(`flag.${f}` as Key)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[13px] text-ink-3">{t("mod.noFlags")}</p>
            )}
          </div>

          {/* private details: moderators only */}
          <div className="mt-3 grid gap-3 rounded-2xl bg-sand-50 p-3.5 text-[13px] sm:grid-cols-2">
            <div>
              <p className="mb-1 flex items-center gap-1 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-3">
                <Lock className="h-3 w-3" aria-hidden />
                {t("mod.private")}
              </p>
              <p>
                {t("mod.contributor")}: <strong>{tx(c.contributorName)}</strong> · {t(c.identity === "anonymous" ? "form.idAnon" : c.identity === "first" ? "form.idFirst" : "form.idFull", { name: c.contributorName.split(" ")[0] }).replace(/\s*\(.*\)/, "")}
              </p>
              <p>
                {t("share.contact")}: {t(`contact.${c.contact}`)}
              </p>
              {c.community && (
                <p>
                  {t("form.fCommunity")}: {tx(c.community)}
                </p>
              )}
              {c.roots && (
                <p className="mt-1 font-semibold text-terra-600">
                  {t("mod.roots")}
                  {c.honours && <span className="font-normal text-ink-2"> · {c.honours}</span>}
                </p>
              )}
            </div>
            <div>
              <p className="mb-1 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-3">{t("mod.consent")}</p>
              <p>
                {t("form.cName")}: {yes(c.consent.name)}
              </p>
              {c.photo && (
                <p>
                  {t("form.cPhoto")}: {yes(c.consent.photo)}
                </p>
              )}
              {c.audio && (
                <p>
                  {t("form.cAudio")}: {yes(c.consent.audio)}
                </p>
              )}
              {c.community && (
                <p>
                  {t("form.cLocation")}: {yes(c.consent.location)}
                </p>
              )}
              <p>
                {t("mod.permission")}: {yes(c.consent.permission)}
              </p>
            </div>
          </div>

          {/* decision */}
          {role === "admin" && (
            <div className="mt-3 flex flex-col gap-2">
              <Textarea label={t("mod.note")} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("mod.notePh")} rows={2} maxLength={400} />
              <div className="flex flex-wrap gap-2">
                {c.status !== "Approved" && (
                  <Button size="sm" icon={<Check className="h-4 w-4" />} onClick={() => decide("Approved")}>
                    {t("mod.approve")}
                  </Button>
                )}
                {c.status !== "Needs review" && c.status !== "Approved" && (
                  <Button size="sm" variant="secondary" icon={<RotateCcw className="h-4 w-4" />} onClick={() => decide("Needs review")}>
                    {t("mod.needs")}
                  </Button>
                )}
                {c.status !== "Rejected" && c.status !== "Approved" && (
                  <Button size="sm" variant="secondary" icon={<X className="h-4 w-4" />} onClick={() => decide("Rejected")}>
                    {t("mod.reject")}
                  </Button>
                )}
                {c.status !== "Archived" && (
                  <Button size="sm" variant="ghost" icon={<Archive className="h-4 w-4" />} onClick={() => decide("Archived")}>
                    {t("mod.archive")}
                  </Button>
                )}
              </div>
            </div>
          )}

          {history.length > 0 && (
            <details className="mt-3 text-[12.5px] text-ink-2">
              <summary className="cursor-pointer font-semibold">{t("mod.history")}</summary>
              <ul className="mt-1.5 space-y-1">
                {history.map((h) => (
                  <li key={h.id}>
                    {t("mod.entry", { who: h.reviewer === "system" ? t("mod.system") : h.reviewer, decision: t(`status.${h.decision}`), date: when(h.at) })}
                    {h.note && <span className="text-ink-3"> · {h.reviewer === "system" ? h.note.split(", ").map((f) => t(`flag.${f}` as Key)).join(", ") : h.note}</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </li>
  );
}
