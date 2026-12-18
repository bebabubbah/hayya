"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Loader2, Sparkles } from "lucide-react";
import { Mark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea, Toggle } from "@/components/ui/Field";
import { Avatar } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { LangSwitch } from "./LangSwitch";
import { PasswordField } from "./PasswordField";
import { CreateAccountForm } from "./CreateAccountForm";
import { applyAccount, landingFor } from "./accountSession";
import { api, useAccount, type AccountKind, type PlatformAccount } from "@/lib/platform";
import { useHayya } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { markIntroSeen } from "@/lib/intro";
import { checkSignIn, DEMO_LOGINS, markSignedIn, ROLE_LANDING, safeNext } from "@/lib/session";
import { EMIRATES } from "@/data/uae";
import { loadAccount, makeAccount, passwordMatches, saveAccount, validateNewAccount, type AccountError, type PersonalAccount } from "@/lib/account";
import type { Role } from "@/lib/types";
import { ABOUT_MAX, checkAbout, type AboutProblem } from "@/lib/organisers";
import { ABOUT_ERRORS } from "@/components/profile/OrganiserCard";
import { cx } from "@/lib/format";
import { tx, useT } from "@/lib/i18n";

const SIGNIN_ERRORS = {
  email: "Enter an email address, like name@example.com.",
  password: "Enter your password.",
  account: "That email and password don't match an account.",
  wrongPassword: "That password doesn't match this account.",
} as const;

const CREATE_ERRORS: Record<AccountError, string> = {
  name: "Enter a name of 2 to 40 characters.",
  nameDetails: "Leave phone numbers, emails and links out of your name.",
  email: "Enter an email address, like name@example.com.",
  password: "Use at least 6 characters.",
  area: "Choose where you live.",
};

/** A sample password, only so the field is not empty when a demo account fills the form. */
const DEMO_PASSWORD = "hayya-demo";

type Pending = Role | "own" | null;

function AccountCard({ name, color, label, busy, dim, onClick }: { name: string; color: string; label: string; busy: boolean; dim: boolean; onClick: () => void }) {
  const first = name.split(" ")[0];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={dim || busy}
      aria-label={tx("Continue as {v0}", { v0: first })}
      className={cx(
        "flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-start transition-colors disabled:cursor-default",
        busy ? "border-terra-400 ring-4 ring-terra-100" : "border-line hover:border-line-strong hover:bg-sand-50",
        dim && "opacity-50",
      )}
    >
      <Avatar name={name} color={color} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-ink">{first}</span>
        <span className="block truncate text-[12.5px] text-ink-2">{label}</span>
      </span>
      {busy && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-terra-600" aria-hidden="true" />}
    </button>
  );
}

export function SignInView() {
  const router = useRouter();
  const params = useSearchParams();
  const setRole = useHayya((s) => s.setRole);
  const signInAccount = useHayya((s) => s.signInAccount);
  const applyToOrganise = useHayya((s) => s.applyToOrganise);
  const { t, isAr } = useT();
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [own, setOwn] = useState<PersonalAccount | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<keyof typeof SIGNIN_ERRORS | null>(null);
  const [serverError, setServerError] = useState("");
  const available = useAccount((s) => s.available);
  const loadAccount_ = useAccount((s) => s.load);
  const [pending, setPending] = useState<Pending>(null);
  // create-account form
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [wantsToOrganise, setWantsToOrganise] = useState(false);
  const [about, setAbout] = useState("");
  const [aboutError, setAboutError] = useState<AboutProblem | null>(null);
  const [createErrors, setCreateErrors] = useState<AccountError[]>([]);

  // the device's own account is read after mount (localStorage is not available on the server)
  useEffect(() => {
    const a = loadAccount();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOwn(a);
    void loadAccount_();
    // ?create=business (or resident / organiser) opens sign-up with that account type
    const want = new URLSearchParams(window.location.search).get("create");
    if (want) setMode("create");
  }, [loadAccount_]);

  const next = safeNext(params.get("next"));

  const enterDemo = (role: Role) => {
    void useAccount.getState().signOut();
    setRole(role);
    markSignedIn();
    markIntroSeen();
    const u = userById(demoAccounts[role].userId)!;
    toast(tx("Signed in as {v0}", { v0: tx(u.name) }), tx(demoAccounts[role].label));
    router.replace(next ?? ROLE_LANDING[role]);
  };

  const enterOwn = (a: PersonalAccount, created = false, organiserAbout?: string) => {
    void useAccount.getState().signOut();
    signInAccount(a);
    markSignedIn();
    markIntroSeen();
    // the request goes to the moderators once the account (and its public profile) exists
    const asked = organiserAbout ? applyToOrganise(organiserAbout) === "ok" : false;
    if (asked) toast(tx("Account created"), tx("Your organiser request is with the moderators."));
    else toast(created ? tx("Account created") : tx("Signed in as {v0}", { v0: a.name }), a.name);
    const role = useHayya.getState().role;
    router.replace(next ?? (asked ? "/organise" : ROLE_LANDING[role]));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (own && email.trim().toLowerCase() === own.email) {
      if (!password) return setError("password");
      if (!(await passwordMatches(own, password))) return setError("wrongPassword");
      setError(null);
      setPending("own");
      return enterOwn(own);
    }
    const r = checkSignIn(email, password);
    if (!r.ok && r.error !== "account") return setError(r.error);
    setError(null);
    setServerError("");
    if (r.ok) {
      setPending(r.role);
      return enterDemo(r.role);
    }
    // a Hayya account on the server
    setPending("own");
    try {
      const { account } = await api<{ account: PlatformAccount }>("/api/auth/signin", { body: { email, password } });
      applyAccount(account);
      toast(tx("Signed in as {v0}", { v0: account.name }));
      router.replace(next ?? landingFor(account, false));
    } catch (err) {
      setPending(null);
      setServerError((err as Error).message);
    }
  };

  // A demo account fills the form the way a person would, then signs in.
  const pickDemo = (role: Role, demoEmail: string) => {
    if (pending) return;
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
    setPending(role);
    window.setTimeout(() => enterDemo(role), 450);
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    const input = { name, email, password, area };
    const errs = validateNewAccount(input);
    setCreateErrors(errs);
    const aboutBad = wantsToOrganise ? checkAbout(about) : null;
    setAboutError(aboutBad);
    if (errs.length || aboutBad) return;
    setPending("own");
    const a = await makeAccount(input);
    saveAccount(a);
    enterOwn(a, true, wantsToOrganise ? about : undefined);
  };

  const switchMode = (m: "signin" | "create") => {
    setMode(m);
    setError(null);
    setCreateErrors([]);
    setPassword("");
  };

  const ce = (k: AccountError) => (createErrors.includes(k) ? CREATE_ERRORS[k] : undefined);
  const nameError = ce("name") ?? ce("nameDetails");

  let body: ReactNode;
  if (mode === "create" && available) {
    const want = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("create") : null;
    body = <CreateAccountForm next={next} onBack={() => switchMode("signin")} initialKind={(["resident", "business", "organiser"] as const).includes(want as AccountKind) ? (want as AccountKind) : null} />;
  } else if (mode === "create") {
    body = (
      <>
        <button type="button" onClick={() => switchMode("signin")} className="-ms-1 mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink">
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Sign in")}
        </button>
        <h1 className="font-display text-[32px] font-bold leading-none text-ink">{tx("Create account")}</h1>
        <form onSubmit={create} noValidate className="mt-7 grid gap-4">
          <Input label="Name" autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} error={nameError} hint="Shown on your profile and in messages you send." maxLength={40} />
          <Input label="Email" type="email" inputMode="email" autoComplete="username" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={ce("email")} hint="Only used to sign in on this device." dir="ltr" />
          <PasswordField id="create-password" value={password} onChange={setPassword} error={ce("password")} autoComplete="new-password" />
          <Select label="Where do you live?" value={area} onChange={(e) => setArea(e.target.value)} error={ce("area")}>
            <option value="">{tx("Choose…")}</option>
            {EMIRATES.map((em) => (
              <optgroup key={em.id} label={tx(em.id)}>
                {em.areas.map((ar) => (
                  <option key={ar.name} value={ar.name}>
                    {tx(ar.name)}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
          <div>
            <Toggle checked={wantsToOrganise} onChange={setWantsToOrganise} label={tx("I also want to organise events")} description={tx("A moderator approves organisers before they can submit events. You can still join and plan straight away.")} />
            {wantsToOrganise && (
              <Textarea
                className="mt-3"
                label="What would you like to organise?"
                rows={3}
                value={about}
                onChange={(e) => {
                  setAbout(e.target.value);
                  if (aboutError) setAboutError(null);
                }}
                error={aboutError ? ABOUT_ERRORS[aboutError] : undefined}
                hint={`${about.trim().length}/${ABOUT_MAX}`}
                placeholder={tx("e.g. Monthly football for teens in Liwa, and a stargazing night in winter.")}
              />
            )}
          </div>
          <Button type="submit" size="lg" className="mt-1 w-full" disabled={!!pending} icon={pending ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}>
            {tx("Create account")}
          </Button>
        </form>
        <p className="mt-6 text-[12px] leading-relaxed text-ink-3">
          <span className="italic">{tx("Demo")}</span> · {tx("Your account is kept on this device. Only your name and where you live are shared, so others can see who follows them or writes to them.")}
        </p>
      </>
    );
  } else {
    body = (
      <>
        <h1 className="font-display text-[32px] font-bold leading-none text-ink">{tx("Sign in")}</h1>
        <form onSubmit={submit} noValidate className="mt-7 grid gap-4">
          <Input
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            error={error === "email" || error === "account" ? SIGNIN_ERRORS[error] : undefined}
            dir="ltr"
          />
          <PasswordField
            id="signin-password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (error) setError(null);
            }}
            error={error === "password" || error === "wrongPassword" ? SIGNIN_ERRORS[error] : undefined}
            autoComplete="current-password"
          />
          {serverError && <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700">{tx(serverError)}</p>}
          <Button type="submit" size="lg" className="mt-1 w-full" disabled={!!pending} icon={pending ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}>
            {pending ? tx("Signing in…") : tx("Sign in")}
          </Button>
        </form>

        {own ? (
          <div className="mt-5">
            <AccountCard name={own.name} color={own.color} label={tx("Your account")} busy={pending === "own"} dim={!!pending && pending !== "own"} onClick={() => !pending && (setPending("own"), enterOwn(own))} />
          </div>
        ) : (
          <p className="mt-5 text-center text-[13.5px] text-ink-2">
            {tx("New to Hayya?")}{" "}
            <button type="button" onClick={() => switchMode("create")} className="font-semibold text-terra-600 hover:text-terra-700">
              {tx("Create account")}
            </button>
          </p>
        )}

        <div className="my-7 flex items-center gap-3 text-[12.5px] font-medium text-ink-3">
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          {tx("Or use a demo account")}
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
        </div>

        <ul className="grid gap-2 sm:grid-cols-2">
          {DEMO_LOGINS.map(({ role, email: demoEmail }) => {
            const acc = demoAccounts[role];
            const u = userById(acc.userId)!;
            return (
              <li key={role}>
                <AccountCard name={tx(u.name)} color={u.color} label={tx(acc.label)} busy={pending === role} dim={!!pending && pending !== role} onClick={() => pickDemo(role, demoEmail)} />
              </li>
            );
          })}
        </ul>

        <p className="mt-6 text-[12px] leading-relaxed text-ink-3">
          <span className="italic">{tx("Demo")}</span> · {tx("Demo accounts accept any password and stay on this device. Accounts you create are real Hayya accounts.")}
        </p>
        <Link href="/journey" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
          <Sparkles className="h-3.5 w-3.5 text-saffron-500" /> {tx("Take the Sand to Stars tour")}
        </Link>
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-[1500] overflow-y-auto bg-ivory">
      <div className="grid min-h-full lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        {/* Picture side: a band on phones, half the screen on wide screens */}
        <section className="relative isolate flex min-h-[230px] flex-col justify-between overflow-hidden bg-[#3a2616] px-6 pb-10 pt-6 sm:min-h-[300px] sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:px-14 lg:pb-14 lg:pt-12">
          <Image src="/images/dunes.jpg" alt="" fill priority sizes="(min-width: 1024px) 52vw, 100vw" className="hy-kenburns -z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1a120b]/85 via-[#1a120b]/25 to-[#1a120b]/10" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <Mark size={36} />
            <LangSwitch tone="dark" className="h-9" />
          </div>
          <div>
            <p className="font-brand text-[clamp(56px,10vw,112px)] font-semibold leading-[0.85] tracking-[-0.03em] text-ivory">
              {isAr ? "حيّا" : "hayya"}
              <span className="text-terra-400">.</span>
            </p>
            <p className="mt-3 max-w-sm text-[15px] font-medium leading-snug text-ivory/85 lg:text-[17px]">{tx("Events, local businesses and discoveries across the UAE.")}</p>
          </div>
          <Link href="/credits" className="absolute bottom-2 end-3 text-[10.5px] text-ivory/55 hover:text-ivory/80">
            {t("home.photoCredit")}
          </Link>
        </section>

        {/* Form side */}
        <section className="relative -mt-6 rounded-t-[28px] bg-ivory px-6 pb-10 pt-8 sm:px-10 lg:mt-0 lg:flex lg:items-center lg:rounded-none lg:px-16">
          <div className="mx-auto w-full max-w-[400px]">{body}</div>
        </section>
      </div>
    </div>
  );
}
