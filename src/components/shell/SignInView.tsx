"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { Mark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Avatar } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { LangSwitch } from "./LangSwitch";
import { useHayya } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { markIntroSeen } from "@/lib/intro";
import { checkSignIn, DEMO_LOGINS, markSignedIn, ROLE_LANDING, safeNext } from "@/lib/session";
import type { Role } from "@/lib/types";
import { cx } from "@/lib/format";
import { tx, useT } from "@/lib/i18n";

const ERRORS = {
  email: "Enter an email address, like name@example.com.",
  password: "Enter your password.",
  account: "No account with that email. Use one of the demo accounts below.",
} as const;

/** A sample password, only so the field is not empty when a demo account fills the form. */
const DEMO_PASSWORD = "hayya-demo";

export function SignInView() {
  const router = useRouter();
  const params = useSearchParams();
  const setRole = useHayya((s) => s.setRole);
  const { t, isAr } = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [pending, setPending] = useState<Role | null>(null);

  const enter = (role: Role) => {
    setRole(role);
    markSignedIn();
    markIntroSeen();
    const u = userById(demoAccounts[role].userId)!;
    toast(tx("Signed in as {v0}", { v0: tx(u.name) }), tx(demoAccounts[role].label));
    router.replace(safeNext(params.get("next")) ?? ROLE_LANDING[role]);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    const r = checkSignIn(email, password);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setPending(r.role);
    enter(r.role);
  };

  // A demo account fills the form the way a person would, then signs in.
  const pickAccount = (role: Role, demoEmail: string) => {
    if (pending) return;
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
    setPending(role);
    window.setTimeout(() => enter(role), 450);
  };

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
            <p className="font-display text-[clamp(56px,10vw,112px)] font-semibold leading-[0.85] tracking-[-0.03em] text-ivory">
              {isAr ? "حيّا" : "hayya"}
              <span className="text-terra-400">.</span>
            </p>
            <p className="mt-3 max-w-sm text-[15px] font-medium leading-snug text-ivory/85 lg:text-[17px]">{tx("Events in Al Dhafra, made with local home businesses.")}</p>
          </div>
          <Link href="/credits" className="absolute bottom-2 end-3 text-[10.5px] text-ivory/55 hover:text-ivory/80">
            {t("home.photoCredit")}
          </Link>
        </section>

        {/* Form side */}
        <section className="relative -mt-6 rounded-t-[28px] bg-ivory px-6 pb-10 pt-8 sm:px-10 lg:mt-0 lg:flex lg:items-center lg:rounded-none lg:px-16">
          <div className="mx-auto w-full max-w-[400px]">
            <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">{tx("Sign in")}</h1>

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
                error={error === "email" || error === "account" ? ERRORS[error] : undefined}
                dir="ltr"
              />
              <Field label="Password" htmlFor="signin-password" error={error === "password" ? ERRORS.password : undefined}>
                <div className="relative">
                  <Input
                    id="signin-password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    aria-invalid={error === "password"}
                    className="pe-11"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? tx("Hide password") : tx("Show password")}
                    aria-pressed={show}
                    className="absolute end-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-3 hover:bg-sand-100 hover:text-ink"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <Button type="submit" size="lg" className="mt-1 w-full" disabled={!!pending} icon={pending ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}>
                {pending ? tx("Signing in…") : tx("Sign in")}
              </Button>
            </form>

            <div className="my-7 flex items-center gap-3 text-[12.5px] font-medium text-ink-3">
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
              {tx("Or use a demo account")}
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
            </div>

            <ul className="grid gap-2 sm:grid-cols-2">
              {DEMO_LOGINS.map(({ role, email: demoEmail }) => {
                const acc = demoAccounts[role];
                const u = userById(acc.userId)!;
                const first = tx(u.name).split(" ")[0];
                const busy = pending === role;
                return (
                  <li key={role}>
                    <button
                      type="button"
                      onClick={() => pickAccount(role, demoEmail)}
                      disabled={!!pending}
                      aria-label={tx("Continue as {v0}", { v0: first })}
                      className={cx(
                        "flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-start transition-colors disabled:cursor-default",
                        busy ? "border-terra-400 ring-4 ring-terra-100" : "border-line hover:border-line-strong hover:bg-sand-50",
                        pending && !busy && "opacity-50",
                      )}
                    >
                      <Avatar name={u.name} color={u.color} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold text-ink">{tx("Continue as {v0}", { v0: first })}</span>
                        <span className="block truncate text-[12.5px] text-ink-2">{tx(acc.label)}</span>
                      </span>
                      {busy && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-terra-600" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 text-[12px] leading-relaxed text-ink-3">
              <span className="italic">{tx("Demo")}</span> · {tx("These four sample accounts are the only ones, and any password works. Nothing leaves this device.")}
            </p>
            <Link href="/journey" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
              <Sparkles className="h-3.5 w-3.5 text-saffron-500" /> {tx("Take the Sand to Stars tour")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
