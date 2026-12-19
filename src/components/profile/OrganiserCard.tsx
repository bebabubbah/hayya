"use client";

import { useRouter } from "next/navigation";
import { BadgeCheck, Clock, Sparkles, XCircle } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { useAccount } from "@/lib/platform";
import { REVIEW_LABEL, type ReviewStatus } from "@/lib/roles";
import { requestOf, type AboutProblem } from "@/lib/organisers";
import { viewerFor } from "@/store/eventsSlice";
import { Button, LinkButton } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

export const ABOUT_ERRORS: Record<AboutProblem, string> = {
  short: "Say a little more: at least 20 characters.",
  long: "Keep it under 300 characters.",
  personal: "Leave phone numbers, emails and links out. Moderators reply in Hayya.",
};

/** Where a person stands as an organiser, and the next thing they can do: apply, wait, switch view or apply again. */
export function OrganiserCard({ className }: { className?: string; compact?: boolean }) {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const requests = useHayya((s) => s.organiserRequests);
  const setView = useHayya((s) => s.setAccountView);
  const setRole = useHayya((s) => s.setRole);
  const server = useAccount((s) => s.account);

  const box = cx("rounded-2xl border border-line bg-white p-4 sm:p-5", className);
  const own = !!server && server.id === accountId && server.kind !== "business";

  // own server accounts apply with the server application
  if (own && !server.isOrganiser) {
    const st = (server.organiserStatus ?? null) as ReviewStatus | null;
    const waiting = st === "submitted" || st === "under_review";
    return (
      <Card
        className={box}
        icon={waiting ? <Clock className="h-5 w-5 text-saffron-500" /> : <Sparkles className="h-5 w-5 text-terra-600" />}
        title={waiting ? "Your organiser application is with the moderators" : "Become an organiser"}
        body={`${st && st !== "draft" ? `${tx("Status")}: ${tx(REVIEW_LABEL[st])}. ` : ""}${waiting ? tx("You'll get a notification when they decide.") : tx(INTRO)}`}
        link={{ label: waiting ? "See your application" : st === "changes_requested" || st === "rejected" ? "Update your application" : st === "draft" ? "Finish your application" : "Apply to organise", primary: !waiting }}
      />
    );
  }

  if (role !== "member" && role !== "organiser") return null;
  const userId = viewerFor(role).userId;
  const req = own && server.isOrganiser ? ({ status: "Approved" } as const) : requestOf(requests, userId);
  const demoPersona = !accountId;

  if (req?.status === "Approved" || (demoPersona && role === "organiser")) {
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
              if (demoPersona) setRole(view);
              else if (!setView(view)) return;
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

  if (req?.status === "Pending")
    return <Card className={box} icon={<Clock className="h-5 w-5 text-saffron-500" />} title="Your organiser application is with the moderators" body={tx("You'll get a notification when they decide.")} link={{ label: "See your application" }} />;

  return (
    <div className={box}>
      {req?.status === "Declined" && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[13px] text-ink-2">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>
            {tx("Your last request was declined.")} {req.note ? <span className="user-text text-ink">“{req.note}”</span> : null}
          </span>
        </p>
      )}
      <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
        <Sparkles className="h-5 w-5 text-terra-600" /> {tx("Become an organiser")}
      </p>
      <p className="mt-1 text-[13.5px] text-ink-2">{tx(INTRO)}</p>
      <div className="mt-3">
        <LinkButton href="/profile/organiser">{req?.status === "Declined" ? tx("Update your application") : tx("Apply to organise")}</LinkButton>
      </div>
    </div>
  );
}

const INTRO = "Organisers create events, plan budgets, find partners and see ideas from the community. A moderator checks a short application first.";

function Card({ className, icon, title, body, link }: { className: string; icon: React.ReactNode; title: string; body: string; link: { label: string; primary?: boolean } }) {
  return (
    <div className={className}>
      <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
        {icon} {tx(title)}
      </p>
      <p className="mt-1 text-[13.5px] text-ink-2">{body}</p>
      <div className="mt-3">
        <LinkButton href="/profile/organiser" variant={link.primary === false ? "secondary" : link.primary ? "primary" : "secondary"}>
          {tx(link.label)}
        </LinkButton>
      </div>
    </div>
  );
}
