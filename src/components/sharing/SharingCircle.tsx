"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Leaf, MapPin, Plus, Search } from "lucide-react";
import { useHayya, currentUserId, publicContributions } from "@/store/useHayya";
import { BRANCHES, type Contribution, type ShareCategory } from "@/data/sharing";
import { normalise, autoCheck } from "@/lib/moderation";
import { useT, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { pageClass, Chip, EmptyState, PageHeader } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { AvailabilityPill, BranchIcon, BranchTag, LangTag, MediaAudio, MediaPhoto, SampleTag, UserText, useDisplayName } from "./parts";

export function SharingCircle() {
  const { t } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const contributions = useHayya((s) => s.contributions);
  const memories = useHayya((s) => s.memories);
  const interests = useHayya((s) => s.interests);
  const all = useMemo(() => publicContributions({ contributions, memories }), [contributions, memories]);
  const [cat, setCat] = useState<ShareCategory | "all">("all");
  const [q, setQ] = useState("");
  const name = useDisplayName();

  const openId = params.get("c");
  const open = openId ? all.find((c) => c.id === openId) : undefined;
  const setOpen = (id: string | null) => router.replace(id ? `${pathname}?c=${id}` : pathname, { scroll: false });

  const list = useMemo(() => {
    const nq = normalise(q.trim());
    return all
      .filter((c) => cat === "all" || c.category === cat)
      .filter((c) => c.availability !== "Archived")
      .filter((c) => !nq || normalise([c.title, c.description, c.community ?? "", c.honours ?? "", name(c)].join(" ")).includes(nq))
      .sort((a, b) => (b.approvedAt ?? b.submittedAt).localeCompare(a.approvedAt ?? a.submittedAt));
  }, [all, cat, q, name]);

  const counts = useMemo(() => Object.fromEntries(BRANCHES.map((b) => [b.id, all.filter((c) => c.category === b.id && c.availability !== "Archived").length])), [all]);
  const interestCount = (id: string) => interests.filter((i) => i.contributionId === id && i.status !== "Withdrawn").length;

  return (
    <div className={cx(pageClass, "pb-16")}>
      <PageHeader
        eyebrow={t("share.kicker")}
        title={t("share.title")}
        actions={
          <>
            <LinkButton href="/ghaf/roots" variant="secondary">
              {t("roots.title")}
            </LinkButton>
            <LinkButton href="/ghaf/sharing/new" icon={<Plus className="h-4 w-4" />}>
              {t("share.cta")}
            </LinkButton>
          </>
        }
      />

      {/* the four branches */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4" role="group" aria-label={t("share.filterLabel")}>
        {BRANCHES.map((b) => {
          const active = cat === b.id;
          return (
            <button
              key={b.id}
              type="button"
              aria-pressed={active}
              onClick={() => setCat(active ? "all" : b.id)}
              className={cx("rounded-2xl border p-3.5 text-start transition-colors", active ? "border-ink bg-white shadow-sm" : "border-line bg-white/60 hover:border-line-strong")}
            >
              <span className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: `${b.tint}40` }}>
                  <BranchIcon cat={b.id} className="h-4 w-4 text-ink" />
                </span>
                <span className="font-semibold">{t(b.label)}</span>
                <span className="ms-auto text-[12px] tabular-nums text-ink-3">{counts[b.id]}</span>
              </span>
              <span className="mt-1.5 block text-[12.5px] leading-snug text-ink-2">{t(b.desc)}</span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{t("share.searchLabel")}</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("share.search")}
            className="h-11 w-full rounded-xl border border-line-strong bg-white ps-10 pe-3.5 text-[14px] focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100"
          />
        </label>
        <div className="flex items-center gap-2">
          <Chip active={cat === "all"} onClick={() => setCat("all")}>
            {t("common.all")}
          </Chip>
          <span className="text-[13px] text-ink-3" aria-live="polite">
            {t("share.count", { n: list.length })}
          </span>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<Leaf className="h-6 w-6" />} title={t("share.empty")} action={<LinkButton href="/ghaf/sharing/new">{t("share.cta")}</LinkButton>} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setOpen(c.id)} className="group flex h-full w-full flex-col overflow-hidden rounded-[22px] border border-line bg-white text-start transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terra-100">
                {c.photo && c.consent.photo && <MediaPhoto media={c.photo} alt="" className="aspect-[16/9] w-full" sizes="(max-width: 640px) 100vw, 400px" />}
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <BranchTag cat={c.category} />
                    <AvailabilityPill a={c.availability} />
                    {c.sample && <SampleTag />}
                  </div>
                  <UserText lang={c.lang} as="h3" className="font-display text-[18px] font-semibold leading-snug">
                    {tx(c.title)}
                  </UserText>
                  <UserText lang={c.lang} className="line-clamp-3 text-[13.5px] text-ink-2">
                    {tx(c.description)}
                  </UserText>
                  <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[12px] text-ink-3">
                    <bdi>{name(c)}</bdi>
                    {c.community && c.consent.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden />
                        {tx(c.community)}
                      </span>
                    )}
                    <LangTag lang={c.lang} />
                    {interestCount(c.id) > 0 && <span>{t("share.interestCount", { n: interestCount(c.id) })}</span>}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && <ContributionDialog c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ContributionDialog({ c, onClose }: { c: Contribution; onClose: () => void }) {
  const { t, date } = useT();
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const me = currentUserId(role, accountId);
  const interests = useHayya((s) => s.interests);
  const sendInterest = useHayya((s) => s.sendInterest);
  const withdrawInterest = useHayya((s) => s.withdrawInterest);
  const setAvailability = useHayya((s) => s.setAvailability);
  const name = useDisplayName();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState<string | undefined>();
  const [asking, setAsking] = useState(false);

  const mine = c.contributorId === me;
  const myInterest = interests.find((i) => i.contributionId === c.id && i.userId === me && i.status !== "Withdrawn");
  const count = interests.filter((i) => i.contributionId === c.id && i.status !== "Withdrawn").length;
  // journal memories are shown here too, but are reached through a moderator rather than by interest
  const isMemoryEntry = !useHayya((s) => s.contributions.some((x) => x.id === c.id));
  const open = c.availability === "Available" || c.availability === "Interest received";

  const send = () => {
    const text = msg.trim();
    if (text.length < 5) return setErr(t("share.errShort"));
    if (autoCheck({ title: "", description: text, hasPhoto: false, hasAudio: false }).includes("personal")) return setErr(t("share.errPersonal"));
    sendInterest(c.id, me, text);
    setAsking(false);
    setMsg("");
    toast(t("share.interestSent"), t("share.interestBody", { name: name(c) }));
  };

  return (
    <Modal open onClose={onClose} size="lg" title={<UserText lang={c.lang} as="span">{tx(c.title)}</UserText>}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <BranchTag cat={c.category} />
          <AvailabilityPill a={c.availability} />
          {c.sample && <SampleTag />}
          <LangTag lang={c.lang} className="ms-1" />
        </div>
        {c.photo && c.consent.photo && <MediaPhoto media={c.photo} alt={tx(c.title)} className="aspect-[16/9] w-full rounded-2xl" sizes="640px" />}
        {c.photo?.credit && c.consent.photo && <p className="-mt-2 text-[11.5px] text-ink-3">{t("roots.photo", { credit: c.photo.credit })}</p>}
        <UserText lang={c.lang} className="whitespace-pre-line text-[15px] leading-relaxed text-ink">
          {tx(c.description)}
        </UserText>
        {c.audio && c.consent.audio && <MediaAudio media={c.audio} label={t("share.listen")} />}
        <dl className="grid gap-x-6 gap-y-2 rounded-2xl bg-sand-50 p-4 text-[13.5px] sm:grid-cols-2">
          <div>
            <dt className="text-[12px] text-ink-3">{t("mod.contributor")}</dt>
            <dd className="font-semibold">{name(c)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-3">{t("form.fCommunity")}</dt>
            <dd className="font-semibold">{c.community && c.consent.location ? c.community : t("share.locationHidden")}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-3">{t("share.contact")}</dt>
            <dd className="font-semibold">{t(`contact.${c.contact}`)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-3">{t("share.status")}</dt>
            <dd className="font-semibold">
              {t(`avail.${c.availability}`)}
              {count > 0 && <span className="font-normal text-ink-3"> · {t("share.interestCount", { n: count })}</span>}
            </dd>
          </div>
          <div className="sm:col-span-2 text-[12px] text-ink-3">{t("share.sharedOn", { date: date(c.approvedAt ?? c.submittedAt, { day: "numeric", month: "long", year: "numeric" }) })}</div>
        </dl>

        {mine ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line p-4">
            <p className="me-auto text-[14px] font-semibold">{t("share.yourOwn")}</p>
            {open ? (
              <Button size="sm" variant="secondary" onClick={() => setAvailability(c.id, "Completed")}>
                {t("share.markDone")}
              </Button>
            ) : (
              c.availability === "Completed" && (
                <Button size="sm" variant="secondary" onClick={() => setAvailability(c.id, "Available")}>
                  {t("share.reopen")}
                </Button>
              )
            )}
          </div>
        ) : isMemoryEntry ? null : myInterest ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-olive-400/40 bg-olive-50 p-4">
            <p className="me-auto text-[14px]">{t("share.already")}</p>
            <Button size="sm" variant="ghost" onClick={() => withdrawInterest(myInterest.id)}>
              {t("share.notInterested")}
            </Button>
          </div>
        ) : !open ? (
          <p className="rounded-2xl bg-sand-50 p-4 text-[14px] text-ink-2">{t("share.notOpen")}</p>
        ) : asking ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-line p-4">
            <p className="font-semibold">{t("share.interestTitle", { name: name(c) })}</p>
            <Textarea
              label={t("share.message")}
              value={msg}
              onChange={(e) => {
                setMsg(e.target.value);
                setErr(undefined);
              }}
              placeholder={t("share.messagePh")}
              rows={3}
              maxLength={600}
              error={err}
              hint={t("form.privacy")}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setAsking(false)}>
                {t("common.cancel")}
              </Button>
              <Button size="sm" onClick={send}>
                {t("share.send")}
              </Button>
            </div>
          </div>
        ) : (
          <Button onClick={() => setAsking(true)} className="self-start">
            {t("share.interest")}
          </Button>
        )}

        {c.leafId && (
          <Link href={`/ghaf?leaf=${encodeURIComponent(c.leafId)}`} className="inline-flex items-center gap-1.5 self-start text-[13.5px] font-semibold text-terra-600 hover:underline">
            <Leaf className="h-4 w-4" aria-hidden />
            {t("share.onTree")}
          </Link>
        )}
      </div>
    </Modal>
  );
}
