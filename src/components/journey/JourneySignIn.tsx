"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, RotateCcw, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import type { Role } from "@/lib/types";
import { demoAccounts, userById } from "@/data/users";
import { markIntroSeen } from "@/lib/intro";
import { markSignedIn } from "@/lib/session";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

const ORDER: Role[] = ["member", "organiser", "business", "admin"];

/**
 * The end of the journey: choose a demo account and enter the app.
 * There are no real accounts or passwords in this prototype; this only picks a demo persona.
 */
export function JourneySignIn({ onClose, onAgain, className }: { onClose?: () => void; onAgain?: () => void; className?: string }) {
  const router = useRouter();
  const setRole = useHayya((s) => s.setRole);
  const current = useHayya((s) => s.role);

  const signIn = (role: Role) => {
    setRole(role);
    markIntroSeen();
    markSignedIn();
    router.push("/");
  };

  return (
    <div className={cx("relative w-full max-w-[440px] rounded-[28px] border border-white/12 bg-[#0d0f1a]/80 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8", className)} role="dialog" aria-modal="true" aria-labelledby="signin-h">
      {onClose && (
        <button type="button" onClick={onClose} className="absolute end-4 top-4 grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" aria-label={tx("Close")}>
          <X className="h-4 w-4" />
        </button>
      )}
      <p className="font-display font-semibold text-[26px] leading-none">{tx("hayya.")}</p>
      <h2 id="signin-h" className="mt-5 font-display font-semibold text-[30px] leading-[1.05] sm:text-[34px]">
        {tx("Welcome to Al Dhafra")}
      </h2>

      <ul className="mt-6 space-y-2">
        {ORDER.map((role) => {
          const acc = demoAccounts[role];
          const u = userById(acc.userId);
          if (!u) return null;
          return (
            <li key={role}>
              <button
                type="button"
                onClick={() => signIn(role)}
                className={cx(
                  "group flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-start transition-colors",
                  role === current ? "border-white/40 bg-white/10" : "border-white/10 bg-white/[0.04] hover:border-white/30 hover:bg-white/10",
                )}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[14px] font-bold" style={{ background: u.color }} aria-hidden="true">
                  {tx(u.name).slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold">
                    {tx(u.name)} <span className="font-normal text-white/55">· {tx(acc.label)}</span>
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-white/50 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[11px] italic text-white/50">{tx("Demo")}</p>
      {onAgain && (
        <button type="button" onClick={onAgain} className="mt-4 inline-flex items-center gap-2 text-[12.5px] font-semibold text-white/70 hover:text-white">
          <RotateCcw className="h-3.5 w-3.5" /> {tx("Travel again")}
        </button>
      )}
    </div>
  );
}
