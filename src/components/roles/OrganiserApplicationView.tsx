"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ChevronLeft, CircleAlert, Clock } from "lucide-react";
import { ApiError, api, useAccount } from "@/lib/platform";
import { ORGANISER_EVENT_TYPES, REVIEW_LABEL, canApplicantEdit, emptyOrganiserApplication, organiserProblems, type OrganiserApplication, type ReviewStatus } from "@/lib/roles";
import { requestOf } from "@/lib/organisers";
import { useHayya } from "@/store/useHayya";
import { viewerFor } from "@/store/eventsSlice";
import { userById } from "@/data/users";
import { applyAccount } from "@/components/shell/accountSession";
import { EmirateAreaFields } from "@/components/shell/CreateAccountForm";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Chip, pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";

interface App {
  id: string;
  status: ReviewStatus;
  data: OrganiserApplication;
  reviewNote: string | null;
  history: { at: string; by: string; status: ReviewStatus; note?: string }[];
  submittedAt: string | null;
}

const STEPS: ReviewStatus[] = ["draft", "submitted", "under_review", "approved"];

/** "Become an organiser": the application, its status and what happens next. Residents keep their account. */
export function OrganiserApplicationView() {
  const router = useRouter();
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const loadMe = useAccount((s) => s.load);
  const storeRole = useHayya((s) => s.role);
  const [app, setApp] = useState<App | null>(null);
  const [form, setForm] = useState<OrganiserApplication | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    void loadMe();
  }, [loadMe]);
  useEffect(() => {
    if (!account || account.kind === "business") return;
    api<{ application: App | null; prefill?: OrganiserApplication }>("/api/organiser-application")
      .then((r) => {
        setApp(r.application);
        setForm(r.application?.data ?? r.prefill ?? null);
      })
      .catch((e) => setLoadError((e as Error).message));
  }, [account]);

  if (status !== "ready") return <Frame><div className="skeleton h-80 rounded-2xl" /></Frame>;
  if (!account && storeRole === "member")
    return (
      <Frame>
        <LocalApplication />
      </Frame>
    );
  if (!account)
    return (
      <Frame>
        <Notice title="Sign in to apply" body="Organiser applications need your own Hayya account, so moderators can reply and you keep your events.">
          <LinkButton href="/signin?next=/profile/organiser">{tx("Sign in or create an account")}</LinkButton>
        </Notice>
      </Frame>
    );
  if (account.kind === "business")
    return (
      <Frame>
        <Notice title="Business accounts can't apply" body="Organisers apply with a personal account. Your business can still partner on events from its studio." />
      </Frame>
    );
  if (loadError) return <Frame><p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(loadError)}</p></Frame>;
  if (!form) return <Frame><div className="skeleton h-80 rounded-2xl" /></Frame>;

  const st: ReviewStatus | null = app?.status ?? null;
  const editable = canApplicantEdit(st);
  const set = <K extends keyof OrganiserApplication>(k: K, v: OrganiserApplication[K]) => {
    setForm((f) => (f ? { ...f, [k]: v } : f));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const err = (k: string) => (errors[k] ? tx(errors[k]) : undefined);

  const save = async (submit: boolean) => {
    if (submit) {
      const p = organiserProblems(form);
      if (Object.keys(p).length) {
        setErrors(p);
        toast(tx("Check the highlighted fields."), undefined, "info");
        return;
      }
    }
    setBusy(true);
    try {
      await api("/api/organiser-application", { method: "PUT", body: { data: form } });
      if (submit) {
        const r = await api<{ application: App }>("/api/organiser-application", { body: {} });
        setApp(r.application);
        toast(tx("Application sent"), tx("A moderator will review it. You'll get a notification."));
        const me = await api<{ account: Parameters<typeof applyAccount>[0] | null }>("/api/auth/me");
        if (me.account) useAccount.getState().set(me.account);
      } else {
        toast(tx("Draft saved"));
        const r = await api<{ application: App }>("/api/organiser-application");
        setApp(r.application);
      }
    } catch (e) {
      const a = e as ApiError;
      if (a.errors) setErrors(a.errors);
      toast(a.message, undefined, "info");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Frame>
      <Progress status={st} />

      {st === "approved" && (
        <Notice tone="olive" icon={<BadgeCheck className="h-5 w-5 text-olive-600" />} title="You're an approved organiser" body="Your resident account stays the same. The organiser view adds event tools, ideas from the community and organiser messages.">
          <Button
            onClick={() => {
              if (account) applyAccount(account);
              router.push("/organise");
            }}
          >
            {tx("Open Organise")}
          </Button>
        </Notice>
      )}
      {(st === "submitted" || st === "under_review") && <Notice icon={<Clock className="h-5 w-5 text-saffron-500" />} title={st === "submitted" ? "Sent. Waiting for a moderator." : "A moderator is reviewing it."} body="You'll get a notification when they decide. You can't edit it while it's being reviewed." />}
      {(st === "changes_requested" || st === "rejected") && (
        <Notice tone="terra" icon={<CircleAlert className="h-5 w-5 text-terra-600" />} title={st === "changes_requested" ? "The moderators asked for changes" : "Your application wasn't approved"} body={st === "changes_requested" ? "Update your answers below and send it again." : "You can change your answers and apply again."}>
          {app?.reviewNote && <p className="user-text rounded-xl bg-white p-3 text-[13.5px] text-ink">“{app.reviewNote}”</p>}
        </Notice>
      )}

      <form
        className="mt-6 grid gap-5 rounded-2xl border border-line bg-white p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save(true);
        }}
      >
        <fieldset disabled={!editable || busy} className="grid gap-5">
          <ApplicationFields form={form} set={set} setPlace={(emirate, area) => setForm((f) => (f ? { ...f, emirate, area } : f))} err={err} />
        </fieldset>
        {editable && (
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {st === "changes_requested" || st === "rejected" ? tx("Send again") : tx("Send application")}
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => save(false)}>
              {tx("Save draft")}
            </Button>
          </div>
        )}
      </form>

      {app && app.history.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-[15px] font-semibold">{tx("History")}</h2>
          <ol className="grid gap-2 border-s-2 border-line ps-3 text-[13px]">
            {app.history.map((h, i) => (
              <li key={i}>
                <span className="font-semibold">{tx(REVIEW_LABEL[h.status])}</span>
                <span className="text-ink-3"> · {timeAgo(h.at, new Date())}</span>
                {h.note && <p className="user-text text-ink-2">{h.note}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </Frame>
  );
}

type SetField = <K extends keyof OrganiserApplication>(k: K, v: OrganiserApplication[K]) => void;

/** The application questions. `local` (demo world) leaves out the private contact fields. */
function ApplicationFields({ form, set, setPlace, err, local }: { form: OrganiserApplication; set: SetField; setPlace: (emirate: string, area: string) => void; err: (k: string) => string | undefined; local?: boolean }) {
  return (
    <>
          <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Public name" hint="Shown on your events and organiser profile." value={form.publicName} onChange={(e) => set("publicName", e.target.value)} error={err("publicName")} maxLength={40} />
        {!local && <Input label="Email for moderators" type="email" dir="ltr" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} error={err("contactEmail")} hint="Private. Never shown on Hayya." />}
        {!local && <Input label="Phone (optional)" type="tel" dir="ltr" value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} error={err("contactPhone")} hint="Private. UAE numbers only." />}
      </div>
      <EmirateAreaFields emirate={form.emirate} area={form.area} label="Where will you mostly organise?" onChange={setPlace} errors={{ emirate: err("emirate"), area: err("area") }} />
      <Textarea label="Introduce yourself" rows={3} maxLength={600} value={form.intro} onChange={(e) => set("intro", e.target.value)} error={err("intro")} hint={`${form.intro.trim().length}/600 · ${tx("at least 40")}`} placeholder={tx("Who you are and what you do in your community.")} />
      <Textarea label="Experience (optional)" rows={3} maxLength={600} value={form.experience} onChange={(e) => set("experience", e.target.value)} error={err("experience")} placeholder={tx("Events you've run or helped with. It's fine if this is your first.")} />
      <div>
        <p className="mb-2 text-[13px] font-semibold text-ink">{tx("What kinds of events?")}</p>
        <div className="flex flex-wrap gap-2">
          {ORGANISER_EVENT_TYPES.map((t) => {
            const on = form.eventTypes.includes(t);
            return (
              <Chip key={t} active={on} onClick={() => set("eventTypes", on ? form.eventTypes.filter((x) => x !== t) : [...form.eventTypes, t])}>
                {tx(t)}
              </Chip>
            );
          })}
        </div>
        {err("eventTypes") && <p className="mt-1.5 text-[12.5px] font-medium text-red-700">{err("eventTypes")}</p>}
      </div>
      <Textarea label="Why do you want to organise on Hayya?" rows={3} maxLength={600} value={form.why} onChange={(e) => set("why", e.target.value)} error={err("why")} hint={`${form.why.trim().length}/600 · ${tx("at least 40")}`} />
      <Textarea label="Anything else (optional)" rows={2} maxLength={600} value={form.supporting} onChange={(e) => set("supporting", e.target.value)} error={err("supporting")} placeholder={tx("Groups you belong to, people who can vouch for you, links to past events.")} />
    </>
  );
}

/**
 * The same application for the demo world: the demo resident (or a device account) fills it in and the demo
 * moderator approves it from Moderation → Organisers. Saved with the demo world, without contact details.
 */
function LocalApplication() {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const requests = useHayya((s) => s.organiserRequests);
  const submit = useHayya((s) => s.submitOrganiserApplication);
  const setRole = useHayya((s) => s.setRole);
  const setView = useHayya((s) => s.setAccountView);
  const userId = viewerFor(role).userId;
  const req = requestOf(requests, userId);
  const me = userById(userId);
  const [form, setForm] = useState<OrganiserApplication>(() => ({ ...emptyOrganiserApplication(), publicName: me?.name ?? "", emirate: "Abu Dhabi", area: me?.area ?? "", ...(req?.details ?? {}) }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (role !== "member")
    return <Notice title="Switch to your resident view to apply" body="Organiser applications come from residents. Moderators and businesses can't apply." />;
  const st: ReviewStatus | null = !req ? null : req.status === "Pending" ? "submitted" : req.status === "Approved" ? "approved" : "rejected";
  const editable = canApplicantEdit(st);
  const set: SetField = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const err = (k: string) => (errors[k] ? tx(errors[k]) : undefined);
  const send = () => {
    const r = submit(form);
    if (!r.ok) {
      setErrors(r.errors);
      toast(tx("Check the highlighted fields."), undefined, "info");
      return;
    }
    toast(tx("Application sent"), tx("A moderator will review it. You'll get a notification."));
  };
  return (
    <>
      <Progress status={st} />
      {st === "approved" && (
        <Notice tone="olive" icon={<BadgeCheck className="h-5 w-5 text-olive-600" />} title="You're an approved organiser" body={accountId ? "Your resident account stays the same. The organiser view adds event tools, ideas from the community and organiser messages." : "In the demo, organiser tools open with the Young organiser persona."}>
          <Button
            onClick={() => {
              if (accountId) setView("organiser");
              else setRole("organiser");
              router.push("/organise");
            }}
          >
            {tx("Open Organise")}
          </Button>
        </Notice>
      )}
      {st === "submitted" && <Notice icon={<Clock className="h-5 w-5 text-saffron-500" />} title="Sent. Waiting for a moderator." body="You'll get a notification when they decide. You can't edit it while it's being reviewed." />}
      {st === "rejected" && (
        <Notice tone="terra" icon={<CircleAlert className="h-5 w-5 text-terra-600" />} title="Your application wasn't approved" body="You can change your answers and apply again.">
          {req?.note && <p className="user-text rounded-xl bg-white p-3 text-[13.5px] text-ink">“{req.note}”</p>}
        </Notice>
      )}
      <form
        className="mt-6 grid gap-5 rounded-2xl border border-line bg-white p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <fieldset disabled={!editable} className="grid gap-5">
          <ApplicationFields form={form} set={set} setPlace={(emirate, area) => setForm((f) => ({ ...f, emirate, area }))} err={err} local />
        </fieldset>
        {editable && (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">{st === "rejected" ? tx("Send again") : tx("Send application")}</Button>
            <p className="text-[12px] text-ink-3">{tx("Moderators reply in Hayya, so no contact details are needed here.")}</p>
          </div>
        )}
      </form>
      {req?.reviewedAt && (
        <section className="mt-6">
          <h2 className="mb-2 text-[15px] font-semibold">{tx("History")}</h2>
          <ol className="grid gap-2 border-s-2 border-line ps-3 text-[13px]">
            <li>
              <span className="font-semibold">{tx("Sent")}</span> <span className="text-ink-3">· {timeAgo(req.at, new Date())}</span>
            </li>
            <li>
              <span className="font-semibold">{tx(req.status === "Approved" ? "Approved" : "Declined")}</span> <span className="text-ink-3">· {timeAgo(req.reviewedAt, new Date())}</span>
            </li>
          </ol>
        </section>
      )}
    </>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className={cx(pageClass, "max-w-3xl pb-24")}>
      <Link href="/profile#settings" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Profile")}
      </Link>
      <h1 className="type-page">{tx("Become an organiser")}</h1>
      <p className="mb-5 mt-1.5 text-[13.5px] text-ink-2">{tx("Organisers create events on Hayya. A moderator reads your answers first. You keep your resident account either way.")}</p>
      {children}
    </div>
  );
}

function Notice({ title, body, icon, tone, children }: { title: string; body: string; icon?: React.ReactNode; tone?: "olive" | "terra"; children?: React.ReactNode }) {
  return (
    <div className={cx("mt-4 grid gap-3 rounded-2xl p-4", tone === "olive" ? "bg-olive-50" : tone === "terra" ? "bg-terra-50" : "bg-sand-50")}>
      <div>
        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
          {icon} {tx(title)}
        </p>
        <p className="mt-1 text-[13.5px] text-ink-2">{tx(body)}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Draft → Sent → Under review → Approved, with where they are now. */
function Progress({ status }: { status: ReviewStatus | null }) {
  const at = status === "changes_requested" || status === "rejected" ? 0 : Math.max(0, STEPS.indexOf(status ?? "draft"));
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label={tx("Application progress")}>
      {STEPS.map((s, i) => (
        <li key={s} className="min-w-0">
          <div className={cx("h-1.5 rounded-full", i <= at ? "bg-terra-500" : "bg-sand-200")} />
          <p className={cx("mt-1 truncate text-[11.5px] font-semibold", i === at ? "text-ink" : "text-ink-3")}>{tx(s === "submitted" ? "Sent" : REVIEW_LABEL[s])}</p>
        </li>
      ))}
    </ol>
  );
}
