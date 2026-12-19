"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, EyeOff, Lightbulb, Plus } from "lucide-react";
import { ApiError, api, useAccount } from "@/lib/platform";
import { IDEA_CATEGORIES, IDEA_STATUS_LABEL, type IdeaInput, type IdeaStatus } from "@/lib/roles";
import { EmirateAreaFields } from "@/components/shell/CreateAccountForm";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Badge, EmptyState, pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { useHayya } from "@/store/useHayya";
import { viewerFor } from "@/store/eventsSlice";

interface MyIdea {
  id: string;
  title: string;
  description: string;
  emirate: string;
  area: string;
  category: string;
  submittedOn: string;
  status: IdeaStatus;
  reviewNote: string;
  consideringCount: number;
}

const TONE: Record<IdeaStatus, "saffron" | "olive" | "red" | "neutral"> = { pending: "saffron", approved: "olive", rejected: "red", removed: "neutral" };

function useSignedIn() {
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const load = useAccount((s) => s.load);
  useEffect(() => {
    void load();
  }, [load]);
  return { account, ready: status === "ready" };
}

function SignInFirst() {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-[14.5px] font-semibold">{tx("Sign in to suggest an idea")}</p>
      <p className="mt-1 text-[13.5px] text-ink-2">{tx("Organisers never see who suggested it. An account lets moderators stop spam and lets you follow your ideas.")}</p>
      <LinkButton href="/signin?next=/ideas/new" className="mt-3">
        {tx("Sign in or create an account")}
      </LinkButton>
    </div>
  );
}

const Anonymous = () => (
  <p className="flex items-start gap-2 rounded-xl bg-olive-50 p-3 text-[13px] text-ink-2">
    <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-olive-600" />
    {tx("Anonymous: organisers see the idea, never your name or account. A moderator checks it first.")}
  </p>
);

/** Your own ideas and where each one is. */
export function MyIdeas() {
  const { account, ready } = useSignedIn();
  const role = useHayya((s) => s.role);
  const local = useHayya((s) => s.localIdeas);
  const me = viewerFor(role).userId;
  const demo = ready && !account && role === "member";
  const localList = useMemo<MyIdea[]>(() => local.filter((i) => i.by === me).map((i) => ({ id: i.id, title: i.title, description: i.description, emirate: i.emirate, area: i.area, category: i.category, submittedOn: i.at.slice(0, 10), status: i.status, reviewNote: i.note ?? "", consideringCount: i.considering.length })), [local, me]);
  const [serverList, setList] = useState<MyIdea[] | null>(null);
  const list = demo ? localList : serverList;
  useEffect(() => {
    if (!account) return;
    api<{ ideas: MyIdea[] }>("/api/ideas?mine=1")
      .then((r) => setList(r.ideas))
      .catch(() => setList([]));
  }, [account]);
  return (
    <div className={cx(pageClass, "max-w-3xl pb-24")}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-page">{tx("Your event ideas")}</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-2">{tx("Ideas you suggested for organisers to pick up.")}</p>
        </div>
        <LinkButton href="/ideas/new" icon={<Plus className="h-4 w-4" />}>
          {tx("Suggest an idea")}
        </LinkButton>
      </div>
      {!ready ? (
        <div className="skeleton h-40 rounded-2xl" />
      ) : !account && !demo ? (
        <SignInFirst />
      ) : list === null ? (
        <div className="skeleton h-40 rounded-2xl" />
      ) : list.length === 0 ? (
        <EmptyState icon={<Lightbulb className="h-5 w-5" />} title={tx("No ideas yet")} body={tx("Is there an event you wish someone would run near you? Suggest it.")} action={<LinkButton href="/ideas/new">{tx("Suggest an idea")}</LinkButton>} />
      ) : (
        <ul className="grid gap-3">
          {list.map((i) => (
            <li key={i.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={TONE[i.status]}>{tx(IDEA_STATUS_LABEL[i.status])}</Badge>
                <Badge>{tx(i.category)}</Badge>
              </div>
              <p className="mt-1.5 font-semibold text-ink">{i.title}</p>
              <p className="user-text mt-0.5 line-clamp-3 text-[13.5px] text-ink-2">{i.description}</p>
              <p className="mt-1.5 text-[12px] text-ink-3">
                {[i.area && tx(i.area), tx(i.emirate)].filter(Boolean).join(", ")}
                {i.status === "approved" && i.consideringCount > 0 && ` · ${tx("{v0} organisers are considering it", { v0: i.consideringCount })}`}
              </p>
              {i.reviewNote && (i.status === "rejected" || i.status === "removed") && <p className="user-text mt-2 rounded-xl bg-sand-50 p-2.5 text-[13px] text-ink-2">{tx("Moderator")}: “{i.reviewNote}”</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Suggest an event idea, anonymously. */
export function SuggestIdea() {
  const router = useRouter();
  const { account, ready } = useSignedIn();
  const role = useHayya((s) => s.role);
  const submitLocal = useHayya((s) => s.submitLocalIdea);
  const demo = ready && !account && role === "member";
  const [v, setV] = useState<IdeaInput>({ title: "", description: "", emirate: account?.emirate ?? "", area: "", category: "", details: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof IdeaInput>(k: K, x: IdeaInput[K]) => {
    setV((o) => ({ ...o, [k]: x }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const err = (k: string) => (errors[k] ? tx(errors[k]) : undefined);
  const send = async () => {
    if (demo) {
      const r = submitLocal(v);
      if (!r.ok) {
        setErrors(r.errors);
        toast(tx("Check the highlighted fields."), undefined, "info");
        return;
      }
      toast(tx("Idea sent"), tx("A moderator checks it, then organisers can see it."));
      router.push("/ideas");
      return;
    }
    setBusy(true);
    try {
      await api("/api/ideas", { body: v });
      toast(tx("Idea sent"), tx("A moderator checks it, then organisers can see it."));
      router.push("/ideas");
    } catch (e) {
      const a = e as ApiError;
      setErrors(a.errors ?? {});
      toast(a.message, undefined, "info");
      setBusy(false);
    }
  };
  return (
    <div className={cx(pageClass, "max-w-3xl pb-24")}>
      <Link href="/ideas" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Your event ideas")}
      </Link>
      <h1 className="type-page">{tx("Suggest an idea")}</h1>
      <p className="mb-4 mt-1.5 text-[13.5px] text-ink-2">{tx("An event you'd like to see. Organisers looking for ideas can pick it up.")}</p>
      {!ready ? (
        <div className="skeleton h-80 rounded-2xl" />
      ) : !account && !demo ? (
        <SignInFirst />
      ) : (
        <form
          className="grid gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Anonymous />
          <Input label="Title" value={v.title} maxLength={80} onChange={(e) => set("title", e.target.value)} error={err("title")} placeholder={tx("e.g. Family stargazing night in the desert")} />
          <Textarea label="What's the idea?" rows={4} maxLength={800} value={v.description} onChange={(e) => set("description", e.target.value)} error={err("description")} hint={`${v.description.trim().length}/800`} />
          <Select label="Category" value={v.category} onChange={(e) => set("category", e.target.value)} error={err("category")}>
            <option value="">{tx("Choose…")}</option>
            {IDEA_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {tx(c)}
              </option>
            ))}
          </Select>
          <EmirateAreaFields emirate={v.emirate} area={v.area} label="Where?" onChange={(emirate, area) => setV((o) => ({ ...o, emirate, area }))} errors={{ emirate: err("emirate"), area: err("area") }} />
          <Textarea label="Details (optional)" rows={2} maxLength={400} value={v.details} onChange={(e) => set("details", e.target.value)} error={err("details")} placeholder={tx("Best time of year, who it's for, anything that would help.")} />
          <div>
            <Button type="submit" disabled={busy}>
              {tx("Send idea")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
