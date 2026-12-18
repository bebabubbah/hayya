"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Clock, Sparkles, XCircle } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { useAccount } from "@/lib/platform";
import { REVIEW_LABEL, type ReviewStatus } from "@/lib/roles";
import { ABOUT_MAX, checkAbout, requestOf, type AboutProblem } from "@/lib/organisers";
import { Button, LinkButton } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

export const ABOUT_ERRORS: Record<AboutProblem, string> = {
  short: "Say a little more: at least 20 characters.",
  long: "Keep it under 300 characters.",
  personal: "Leave phone numbers, emails and links out. Moderators reply in Hayya.",
};

/**
 * Where a person stands as an organiser, and the next thing they can do: ask, wait, switch view or ask again.
 * Demo personas have a fixed role, so they get a short note instead.
 */
export function OrganiserCard({ className, compact = false }: { className?: string; compact?: boolean }) {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const requests = useHayya((s) => s.organiserRequests);
  const apply = useHayya((s) => s.applyToOrganise);
  const setView = useHayya((s) => s.setAccountView);
  const [about, setAbout] = useState("");
  const [error, setError] = useState<AboutProblem | null>(null);
  const [open, setOpen] = useState(!compact);
  const server = useAccount((s) => s.account);

  const box = cx("rounded-2xl border border-line bg-white p-4 sm:p-5", className);

  if (!accountId) {
    if (role !== "member") return null;
    return (
      <div className={box}>
        <p className="text-[14.5px] font-semibold text-ink">{tx("Want to put an event on Hayya?")}</p>
        <p className="mt-1 text-[13.5px] text-ink-2">
          {tx("Only organisers approved by a moderator can submit events. Create your own account to ask, or switch to the Young organiser demo.")}
        </p>
      </div>
    );
  }

  // own server accounts apply with the full organiser application
  if (server && server.id === accountId && server.kind !== "business") {
    const st = (server.organiserStatus ?? null) as ReviewStatus | null;
    if (!server.isOrganiser) {
      const waiting = st === "submitted" || st === "under_review";
      return (
        <div className={box}>
          <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
            {waiting ? <Clock className="h-5 w-5 text-saffron-500" /> : <Sparkles className="h-5 w-5 text-terra-600" />}
            {waiting ? tx("Your organiser application is with the moderators") : tx("Become an organiser")}
          </p>
          <p className="mt-1 text-[13.5px] text-ink-2">
            {st && st !== "draft" ? `${tx("Status")}: ${tx(REVIEW_LABEL[st])}. ` : ""}
            {waiting ? tx("You'll get a notification when they decide.") : tx("Organisers create events, plan budgets, find partners and see ideas from the community. A moderator checks a short application first.")}
          </p>
          <div className="mt-3">
            <LinkButton href="/profile/organiser" variant={waiting ? "secondary" : "primary"}>
              {waiting ? tx("See your application") : st === "changes_requested" || st === "rejected" ? tx("Update your application") : st === "draft" ? tx("Finish your application") : tx("Apply to organise")}
            </LinkButton>
          </div>
        </div>
      );
    }
  }

  const req = server && server.id === accountId && server.isOrganiser ? ({ status: "Approved" } as const) : requestOf(requests, accountId);

  if (req?.status === "Approved") {
    const asOrganiser = role === "organiser";
    return (
      <div className={box}>
        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
          <BadgeCheck className="h-5 w-5 text-olive-600" /> {tx("You're an approved organiser")}
        </p>
        <p className="mt-1 text-[13.5px] text-ink-2">
          {asOrganiser ? tx("You're using the organiser view. Switch back any time to browse as a member.") : tx("Switch to the organiser view to submit and run events.")}
        </p>
        <div className="mt-3">
          <Button
            variant={asOrganiser ? "secondary" : "primary"}
            onClick={() => {
              const view = asOrganiser ? "member" : "organiser";
              if (!setView(view)) return;
              toast(view === "organiser" ? tx("Organiser view") : tx("Member view"));
              router.push(view === "organiser" ? "/organise" : "/");
            }}
          >
            {asOrganiser ? tx("Switch to member view") : tx("Switch to organiser view")}
          </Button>
        </div>
      </div>
    );
  }

  if (req?.status === "Pending") {
    return (
      <div className={box}>
        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
          <Clock className="h-5 w-5 text-saffron-500" /> {tx("Your organiser request is waiting for a moderator")}
        </p>
        <p className="mt-1 text-[13.5px] text-ink-2">{tx("You'll get a notification when they decide. Meanwhile you can plan events and save drafts.")}</p>
        <p className="mt-2 rounded-xl bg-sand-50 p-3 text-[13px] text-ink-2">“{req.about}”</p>
      </div>
    );
  }

  const send = () => {
    const bad = checkAbout(about);
    if (bad) return setError(bad);
    const r = apply(about);
    if (r === "ok") {
      setAbout("");
      setError(null);
      toast(tx("Request sent to the moderators"));
    } else if (r !== "denied") setError(r);
  };

  return (
    <div className={box}>
      {req?.status === "Declined" && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[13px] text-ink-2">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>
            {tx("Your last request was declined.")} {req.note ? <span className="text-ink">“{req.note}”</span> : null}
          </span>
        </p>
      )}
      <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
        <Sparkles className="h-5 w-5 text-terra-600" /> {tx("Organise events on Hayya")}
      </p>
      <p className="mt-1 text-[13.5px] text-ink-2">
        {tx("Anyone can plan. To submit events, a moderator approves you first, usually after a quick look at what you want to run.")}
      </p>
      {open ? (
        <div className="mt-3 grid gap-3">
          <Textarea
            label="What would you like to organise?"
            rows={3}
            maxLength={ABOUT_MAX + 50}
            value={about}
            onChange={(e) => {
              setAbout(e.target.value);
              if (error) setError(null);
            }}
            error={error ? ABOUT_ERRORS[error] : undefined}
            hint={`${about.trim().length}/${ABOUT_MAX}`}
            placeholder={tx("e.g. Monthly football for teens in Liwa, and a stargazing night in winter.")}
          />
          <div>
            <Button onClick={send}>{req?.status === "Declined" ? tx("Ask again") : tx("Ask to become an organiser")}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => setOpen(true)}>{tx("Ask to become an organiser")}</Button>
          <LinkButton href="/profile#settings" variant="ghost">
            {tx("More in your profile")}
          </LinkButton>
        </div>
      )}
    </div>
  );
}
