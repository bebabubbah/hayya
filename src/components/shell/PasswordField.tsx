"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, Input } from "@/components/ui/Field";
import { tx } from "@/lib/i18n";

export function PasswordField({ id, value, onChange, error, autoComplete, hint }: { id: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label="Password" htmlFor={id} error={error} hint={hint}>
      <div className="relative">
        <Input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className="pe-11" dir="ltr" />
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
  );
}
