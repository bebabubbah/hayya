"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarHeart, ChevronLeft, Loader2, Store, UserRound, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { api, ApiError, type AccountKind, type PlatformAccount } from "@/lib/platform";
import { EMIRATES, areasOf, isEmirate, type Emirate } from "@/data/uae";
import { ABOUT_MAX, checkAbout, type AboutProblem } from "@/lib/organisers";
import { ABOUT_ERRORS } from "@/components/profile/OrganiserCard";
import { cx } from "@/lib/format";
import { tx, useT } from "@/lib/i18n";
import { applyAccount, landingFor } from "./accountSession";
import { PasswordField } from "./PasswordField";

const TYPES: { kind: AccountKind; icon: LucideIcon; title: string; body: string }[] = [
  { kind: "resident", icon: UserRound, title: "Resident / community member", body: "Join events, share sightings and order from local businesses." },
  { kind: "business", icon: Store, title: "Business", body: "Set up a storefront, list products and get enquiries." },
  { kind: "organiser", icon: CalendarHeart, title: "Event organiser", body: "Plan events and work with local businesses." },
];

/** Emirate, then city or area within it. */
export function EmirateAreaFields({ emirate, area, onChange, errors, label = "Where are you based?" }: { emirate: string; area: string; onChange: (emirate: string, area: string) => void; errors?: { emirate?: string; area?: string }; label?: string }) {
  const { isAr } = useT();
  const list = isEmirate(emirate) ? areasOf(emirate) : [];
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="sr-only">{tx(label)}</legend>
      <Select label="Emirate" value={emirate} onChange={(e) => onChange(e.target.value, "")} error={errors?.emirate}>
        <option value="">{tx("Choose…")}</option>
        {EMIRATES.map((e) => (
          <option key={e.id} value={e.id}>
            {isAr ? e.ar : e.id}
          </option>
        ))}
      </Select>
      <Select label="City or area" value={area} onChange={(e) => onChange(emirate, e.target.value)} error={errors?.area} disabled={!list.length}>
        <option value="">{list.length ? tx("Choose…") : tx("Choose an emirate first")}</option>
        {list.map((a) => (
          <option key={a.name} value={a.name}>
            {isAr ? a.ar : a.name}
            {a.region && !isAr ? ` · ${a.region}` : ""}
          </option>
        ))}
      </Select>
    </fieldset>
  );
}

export function CreateAccountForm({ next, onBack, initialKind }: { next: string | null; onBack: () => void; initialKind?: AccountKind | null }) {
  const router = useRouter();
  const [kind, setKind] = useState<AccountKind | null>(initialKind ?? null);
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emirate, setEmirate] = useState<Emirate | "">("");
  const [area, setArea] = useState("");
  const [about, setAbout] = useState("");
  const [aboutError, setAboutError] = useState<AboutProblem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !kind) return;
    const aboutBad = kind === "organiser" ? checkAbout(about) : null;
    setAboutError(aboutBad);
    setFormError("");
    setBusy(true);
    try {
      if (aboutBad) throw new ApiError("", 400, {});
      const { account } = await api<{ account: PlatformAccount }>("/api/auth/signup", { body: { kind, name, businessName, email, password, emirate, area, about } });
      setErrors({});
      applyAccount(account);
      // organisers finish a short application next; a moderator approves it
      toast(tx("Account created"), kind === "organiser" ? tx("Next: finish your organiser application.") : account.name);
      router.replace(next ?? landingFor(account, true));
    } catch (err) {
      const ae = err as ApiError;
      setErrors(ae.errors ?? {});
      if (ae.message && !Object.keys(ae.errors ?? {}).length) setFormError(ae.message);
      setBusy(false);
    }
  };

  if (!kind) {
    return (
      <>
        <button type="button" onClick={onBack} className="-ms-1 mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink">
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Sign in")}
        </button>
        <h1 className="font-display text-[32px] font-bold leading-none text-ink">{tx("Create account")}</h1>
        <p className="mt-3 text-[14px] text-ink-2">{tx("What kind of account do you need?")}</p>
        <ul className="mt-6 grid gap-2.5">
          {TYPES.map((t) => (
            <li key={t.kind}>
              <button
                type="button"
                onClick={() => setKind(t.kind)}
                className="group flex w-full items-center gap-3.5 rounded-2xl border border-line bg-white p-4 text-start transition-colors hover:border-line-strong hover:bg-sand-50"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sand-100 text-ink">
                  <t.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">{tx(t.title)}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{tx(t.body)}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const meta = TYPES.find((t) => t.kind === kind)!;
  return (
    <>
      <button type="button" onClick={() => (initialKind ? onBack() : setKind(null))} className="-ms-1 mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Account type")}
      </button>
      <p className="flex items-center gap-2 text-[13px] font-semibold text-terra-700">
        <meta.icon className="h-4 w-4" /> {tx(meta.title)}
      </p>
      <h1 className="mt-1.5 font-display text-[30px] font-bold leading-none text-ink">{kind === "business" ? tx("Register your business") : tx("Create account")}</h1>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
        {kind === "business" && <Input label="Business name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} error={errors.businessName} maxLength={60} autoComplete="organization" />}
        <Input label={kind === "business" ? "Your name" : "Name"} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={40} hint={kind === "business" ? "The person managing the account." : "Shown on your profile."} />
        <Input label="Email" type="email" inputMode="email" autoComplete="username" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} dir="ltr" />
        <PasswordField id="create-password" value={password} onChange={setPassword} error={errors.password} autoComplete="new-password" hint="At least 8 characters." />
        <EmirateAreaFields
          emirate={emirate}
          area={area}
          onChange={(em, ar) => {
            setEmirate(em as Emirate | "");
            setArea(ar);
          }}
          errors={{ emirate: errors.emirate, area: errors.area }}
          label={kind === "business" ? "Where is your business?" : "Where are you based?"}
        />
        {kind === "organiser" && (
          <Textarea
            label="What would you like to organise?"
            rows={3}
            value={about}
            onChange={(e) => {
              setAbout(e.target.value);
              if (aboutError) setAboutError(null);
            }}
            error={aboutError ? ABOUT_ERRORS[aboutError] : undefined}
            hint={`${tx("A moderator approves organisers before they can publish events.")} ${about.trim().length}/${ABOUT_MAX}`}
            placeholder={tx("e.g. A monthly beach clean-up in Fujairah and a family stargazing night.")}
          />
        )}
        {formError && <p className={cx("rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700")}>{tx(formError)}</p>}
        <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy} icon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}>
          {kind === "business" ? tx("Create business account") : tx("Create account")}
        </Button>
        {kind === "business" && <p className="text-[12.5px] text-ink-3">{tx("Next, you'll add your business details, location, at least four products and your trade licence. Hayya reviews every business before its storefront goes public.")}</p>}
      </form>
    </>
  );
}
