import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

const control =
  "w-full rounded-xl border border-line-strong bg-white px-3.5 text-[14px] text-ink placeholder:text-ink-3 transition-colors focus:border-terra-400 focus:outline-none focus:ring-4 focus:ring-terra-100 aria-[invalid=true]:border-red-400";

export function Field({ label, hint, error, children, className, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
        {tx(label)}
      </label>
      {children}
      {error ? <p className="text-[12px] font-medium text-red-700">{tx(error)}</p> : hint ? <p className="text-[12px] text-ink-3">{typeof hint === "string" ? tx(hint) : hint}</p> : null}
    </div>
  );
}

export function Input({ label, hint, error, className, ...rest }: { label?: string; hint?: ReactNode; error?: string } & ComponentProps<"input">) {
  const id = useId();
  const el = <input id={id} aria-invalid={!!error} className={cx(control, "h-11", !label && className)} {...rest} />;
  if (!label) return el;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      {el}
    </Field>
  );
}

export function Textarea({ label, hint, error, className, rows = 4, ...rest }: { label?: string; hint?: ReactNode; error?: string } & ComponentProps<"textarea">) {
  const id = useId();
  const el = <textarea id={id} rows={rows} aria-invalid={!!error} className={cx(control, "py-2.5 leading-relaxed", !label && className)} {...rest} />;
  if (!label) return el;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      {el}
    </Field>
  );
}

export function Select({ label, hint, error, className, children, ...rest }: { label?: string; hint?: ReactNode; error?: string } & ComponentProps<"select">) {
  const id = useId();
  const el = (
    <select id={id} aria-invalid={!!error} className={cx(control, "h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%238a7d72%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_12px_center] bg-no-repeat pe-9", !label && className)} {...rest}>
      {children}
    </select>
  );
  if (!label) return el;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      {el}
    </Field>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-white p-3.5">
      <span>
        <span className="block text-[14px] font-semibold text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[12.5px] text-ink-2">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-sand-200 transition-colors peer-checked:bg-olive-500 peer-focus-visible:ring-4 peer-focus-visible:ring-terra-100" />
        <span className="absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
      </span>
    </label>
  );
}
