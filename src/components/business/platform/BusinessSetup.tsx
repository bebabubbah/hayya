"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Lock, Send } from "lucide-react";
import {
  BUSINESS_CATEGORIES,
  LICENCE_AUTHORITIES,
  MIN_PRODUCTS,
  canEdit,
  canSubmitFrom,
  detailsProblems,
  imageProblems,
  locationProblems,
  verificationProblems,
  type BusinessProfile,
  type StepId,
  type Verification,
} from "@/lib/business";
import { EMIRATES, emirateInfo, isEmirate } from "@/data/uae";
import { api } from "@/lib/platform";
import { pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Select, Textarea, Toggle } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { LocationPicker } from "@/components/map/LocationPicker";
import { EmirateAreaFields } from "@/components/shell/CreateAccountForm";
import { cx } from "@/lib/format";
import { tx, useT } from "@/lib/i18n";
import { BusinessNav, Checklist, Panel, UploadField } from "./parts";
import { ProductManager } from "./ProductManager";
import { BusinessGate } from "./BusinessGate";
import type { MyBusiness } from "./useMyBusiness";

type Step = StepId | "review";
const STEPS: { id: Step; title: string }[] = [
  { id: "details", title: "Business details" },
  { id: "location", title: "Location" },
  { id: "images", title: "Logo and cover" },
  { id: "products", title: "Products" },
  { id: "verification", title: "Verification" },
  { id: "review", title: "Review and submit" },
];

export function BusinessSetupPage() {
  return <BusinessGate>{(ctx) => <BusinessSetup data={ctx.data} reload={ctx.reload} />}</BusinessGate>;
}

function BusinessSetup({ data, reload }: { data: MyBusiness; reload: () => Promise<void> }) {
  const router = useRouter();
  const params = useSearchParams();
  const { isAr } = useT();
  const b = data.business;
  const stepParam = params.get("step") as Step | null;
  const firstOpen = data.checklist.find((c) => !c.done)?.id ?? "review";
  const [step, setStep] = useState<Step>(stepParam && STEPS.some((s) => s.id === stepParam) ? stepParam : firstOpen);
  const [profile, setProfile] = useState<BusinessProfile>(b.profile);
  const [verification, setVerification] = useState<Verification>(b.verification);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const editable = canEdit(b.status);
  const approved = b.status === "approved";
  const set = (p: Partial<BusinessProfile>) => setProfile((x) => ({ ...x, ...p }));
  const setV = (p: Partial<Verification>) => setVerification((x) => ({ ...x, ...p }));

  const go = (s: Step) => {
    setStep(s);
    setErrors({});
    router.replace(`/business/setup?step=${s}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const problemsFor = (s: Step) =>
    s === "details" ? detailsProblems(profile) : s === "location" ? locationProblems(profile) : s === "images" ? imageProblems(profile) : s === "verification" ? verificationProblems(verification) : {};

  /** Save the draft. Incomplete sections are saved too; problems are shown, not blocking. */
  const save = async (andNext: boolean) => {
    if (!editable) return;
    setSaving(true);
    try {
      await api("/api/business/me", { method: "PUT", body: { profile, verification } });
      await reload();
      const p = problemsFor(step);
      setErrors(p);
      if (andNext && !Object.keys(p).length) {
        const i = STEPS.findIndex((s) => s.id === step);
        go(STEPS[Math.min(i + 1, STEPS.length - 1)].id);
      } else if (Object.keys(p).length) toast(tx("Draft saved"), tx("Some fields still need attention."), "info");
      else toast(tx("Draft saved"));
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      await api("/api/business/me/submit", { method: "POST" });
      await reload();
      toast(tx("Submitted for review"), tx("We'll let you know here when a reviewer has looked at it."));
      router.push("/business");
    } catch (e) {
      toast((e as Error).message, undefined, "info");
      await reload();
    } finally {
      setSubmitting(false);
    }
  };

  const idx = STEPS.findIndex((s) => s.id === step);
  const savedFlag = JSON.stringify(profile) !== JSON.stringify(b.profile) || JSON.stringify(verification) !== JSON.stringify(b.verification);
  const em = isEmirate(profile.emirate) ? emirateInfo(profile.emirate) : null;

  return (
    <div className={cx(pageClass, "pb-24")}>
      <BusinessNav current="/business/setup" name={b.profile.name} logo={b.profile.logo} status={b.status} storeId={b.id} />
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-paper p-3">
            <Checklist items={data.checklist} current={step} onPick={(id) => go(id)} />
            <button type="button" onClick={() => go("review")} className={cx("mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13.5px] font-semibold", step === "review" ? "bg-white shadow-card" : "hover:bg-white/70")}>
              <Send className="h-4 w-4 text-terra-600" /> {tx("Review and submit")}
            </button>
          </div>
        </aside>

        <div className="min-w-0">
          {!editable && (
            <p className="mb-4 flex items-start gap-2 rounded-2xl bg-saffron-50 px-4 py-3 text-[13.5px] text-ink">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" />
              {tx("Your application is with the reviewers, so it can't be changed right now. You'll get a notification when they reply.")}
            </p>
          )}
          {approved && step !== "products" && (
            <p className="mb-4 flex items-start gap-2 rounded-2xl bg-olive-50 px-4 py-3 text-[13.5px] text-ink">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-olive-600" />
              {tx("Your business is approved. Changes to the description, contact details, pictures and location go live straight away. The business name and licence details can't be changed here.")}
            </p>
          )}
          <p className="mb-1 text-[12.5px] font-semibold text-ink-3">
            {tx("Step {v0} of {v1}", { v0: idx + 1, v1: STEPS.length })}
          </p>
          <h2 className="type-section mb-4">{tx(STEPS[idx].title)}</h2>

          <fieldset disabled={!editable} className="min-w-0">
            {step === "details" && (
              <Panel>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Business name" value={profile.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} disabled={approved} maxLength={60} />
                  <Select label="Category" value={profile.category} onChange={(e) => set({ category: e.target.value as BusinessProfile["category"] })} error={errors.category}>
                    <option value="">{tx("Choose…")}</option>
                    {BUSINESS_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {tx(c)}
                      </option>
                    ))}
                  </Select>
                  <Textarea className="sm:col-span-2" label="Description" rows={4} value={profile.description} onChange={(e) => set({ description: e.target.value })} error={errors.description} maxLength={1200} hint={`${tx("What you make or offer, and what makes it yours.")} ${profile.description.length}/1200`} />
                  <Input label="Business email" type="email" value={profile.email} onChange={(e) => set({ email: e.target.value })} error={errors.email} dir="ltr" />
                  <Input label="Contact number" type="tel" inputMode="tel" placeholder="050 123 4567" value={profile.phone} onChange={(e) => set({ phone: e.target.value })} error={errors.phone} dir="ltr" />
                  <Input className="sm:col-span-2" label="Website (optional)" placeholder="https://" value={profile.website} onChange={(e) => set({ website: e.target.value })} error={errors.website} dir="ltr" />
                </div>
                <p className="mb-2 mt-5 text-[13px] font-semibold text-ink">{tx("Social media (optional)")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["instagram", "tiktok", "x", "facebook"] as const).map((k) => (
                    <Input key={k} aria-label={k} placeholder={{ instagram: "Instagram @handle", tiktok: "TikTok @handle", x: "X @handle", facebook: "Facebook page link" }[k]} value={profile.socials[k] ?? ""} onChange={(e) => set({ socials: { ...profile.socials, [k]: e.target.value } })} dir="ltr" />
                  ))}
                </div>
                <div className="mt-5">
                  <Toggle checked={profile.showContact} onChange={(v) => set({ showContact: v })} label={tx("Show my email and number on the storefront")} description={tx("Off: customers contact you through Hayya enquiries only.")} />
                </div>
              </Panel>
            )}

            {step === "location" && (
              <Panel>
                <div className="grid gap-4">
                  <EmirateAreaFields
                    emirate={profile.emirate}
                    area={profile.area}
                    onChange={(e, a) => set({ emirate: e as BusinessProfile["emirate"], area: a })}
                    errors={{ emirate: errors.emirate, area: errors.area }}
                    label="Where is your business?"
                  />
                  <Input label="Full address" placeholder={tx("Building, street, area")} value={profile.address} onChange={(e) => set({ address: e.target.value })} error={errors.address} maxLength={200} />
                  <div>
                    <p className="mb-2 text-[13px] font-semibold text-ink">{tx("Pin on the map")}</p>
                    <LocationPicker
                      value={profile.coords}
                      onChange={(c) => set({ coords: c })}
                      why="Only used to place your pin. Not tracked or stored elsewhere."
                      error={errors.coords}
                      start={em ? { center: em.center, zoom: em.zoom } : undefined}
                    />
                  </div>
                </div>
              </Panel>
            )}

            {step === "images" && (
              <Panel>
                <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
                  <UploadField label="Logo or profile picture" purpose="logo" shape="square" value={profile.logo} onChange={(logo) => set({ logo })} error={errors.logo} hint="Square works best." />
                  <UploadField label="Cover picture" purpose="cover" value={profile.cover} onChange={(cover) => set({ cover })} error={errors.cover} hint="Wide picture of your products or place." />
                </div>
              </Panel>
            )}
          </fieldset>

          {step === "products" && (
            <Panel>
              <ProductManager products={data.products} locked={b.status === "submitted" || b.status === "under_review"} onChange={() => void reload()} />
            </Panel>
          )}

          {step === "verification" && (
            <fieldset disabled={!editable || approved} className="min-w-0">
              <Panel>
                <p className="mb-4 flex items-start gap-2 rounded-xl bg-sand-50 px-3 py-2.5 text-[13px] text-ink-2">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
                  {tx("Private. Only Hayya's reviewers see this. It's used to check your business and never shown on your storefront.")}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Trade licence number" value={verification.licenceNumber} onChange={(e) => setV({ licenceNumber: e.target.value })} error={errors.licenceNumber} dir="ltr" />
                  <Select label="Issuing emirate" value={verification.issuingEmirate} onChange={(e) => setV({ issuingEmirate: e.target.value as Verification["issuingEmirate"] })} error={errors.issuingEmirate}>
                    <option value="">{tx("Choose…")}</option>
                    {EMIRATES.map((e) => (
                      <option key={e.id} value={e.id}>
                        {isAr ? e.ar : e.id}
                      </option>
                    ))}
                  </Select>
                  <Select className="sm:col-span-2" label="Issuing authority" value={verification.authority} onChange={(e) => setV({ authority: e.target.value })} error={errors.authority}>
                    <option value="">{tx("Choose…")}</option>
                    {LICENCE_AUTHORITIES.map((a) => (
                      <option key={a} value={a}>
                        {tx(a)}
                      </option>
                    ))}
                  </Select>
                  <div className="sm:col-span-2">
                    <UploadField label="Copy of the trade licence" purpose="licence" shape="doc" value={verification.licenceFile} onChange={(licenceFile) => setV({ licenceFile })} error={errors.licenceFile} hint="PDF or photo, up to 3 MB. Stored privately." />
                  </div>
                  <Input label="Contact person" value={verification.contactName} onChange={(e) => setV({ contactName: e.target.value })} error={errors.contactName} />
                  <Input label="Contact number for verification" type="tel" value={verification.contactPhone} onChange={(e) => setV({ contactPhone: e.target.value })} error={errors.contactPhone} dir="ltr" />
                  <Input className="sm:col-span-2" label="Email for verification" type="email" value={verification.contactEmail} onChange={(e) => setV({ contactEmail: e.target.value })} error={errors.contactEmail} dir="ltr" />
                </div>
                <label className="mt-5 flex items-start gap-2.5 rounded-xl border border-line p-3 text-[13.5px]">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-terra-500" checked={verification.termsAccepted} onChange={(e) => setV({ termsAccepted: e.target.checked })} />
                  <span>
                    {tx("I confirm the information is accurate, that I'm allowed to represent this business, and I agree to Hayya's business terms: listings must be real products we can supply, and Hayya may remove a storefront that breaks them.")}
                    {errors.termsAccepted && <span className="mt-1 block text-[12px] font-medium text-red-700">{tx(errors.termsAccepted)}</span>}
                  </span>
                </label>
              </Panel>
            </fieldset>
          )}

          {step === "review" && (
            <Panel>
              {data.blockers.length > 0 && canSubmitFrom(b.status) ? (
                <div className="mb-5 rounded-xl bg-sand-50 p-4">
                  <p className="text-[14px] font-semibold text-ink">{tx("Before you can submit")}</p>
                  <ul className="mt-2 list-disc space-y-1 ps-5 text-[13.5px] text-ink-2">
                    {data.blockers.map((x) => (
                      <li key={x}>{tx(x)}</li>
                    ))}
                  </ul>
                </div>
              ) : canSubmitFrom(b.status) ? (
                <p className="mb-5 rounded-xl bg-olive-50 p-4 text-[14px] font-semibold text-olive-600">{tx("Everything is ready. A reviewer will check your details and products before your storefront goes public.")}</p>
              ) : null}
              <dl className="grid gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-[180px_1fr]">
                <dt className="text-ink-3">{tx("Business")}</dt>
                <dd className="font-semibold">{b.profile.name || "—"}</dd>
                <dt className="text-ink-3">{tx("Category")}</dt>
                <dd>{b.profile.category ? tx(b.profile.category) : "—"}</dd>
                <dt className="text-ink-3">{tx("Location")}</dt>
                <dd>{b.profile.area ? `${tx(b.profile.area)}, ${tx(b.profile.emirate)}` : "—"}</dd>
                <dt className="text-ink-3">{tx("Products")}</dt>
                <dd>
                  {data.products.length}/{MIN_PRODUCTS}
                </dd>
                <dt className="text-ink-3">{tx("Trade licence")}</dt>
                <dd>{b.verification.licenceNumber ? `${b.verification.licenceNumber} · ${tx(b.verification.issuingEmirate)}` : "—"}</dd>
              </dl>
              {canSubmitFrom(b.status) && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button size="lg" onClick={submit} disabled={data.blockers.length > 0 || submitting || savedFlag} icon={submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}>
                    {tx("Submit for approval")}
                  </Button>
                  {savedFlag && <span className="text-[12.5px] text-ink-3">{tx("Save your changes first.")}</span>}
                </div>
              )}
              {!canSubmitFrom(b.status) && (
                <LinkButton href="/business" variant="secondary" className="mt-6">
                  {tx("See your application status")}
                </LinkButton>
              )}
            </Panel>
          )}

          {/* Step navigation */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            {idx > 0 ? (
              <Button variant="ghost" onClick={() => go(STEPS[idx - 1].id)} icon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}>
                {tx("Back")}
              </Button>
            ) : (
              <Link href="/business" className="text-[13.5px] font-semibold text-ink-2 hover:text-ink">
                {tx("Overview")}
              </Link>
            )}
            {step !== "review" && step !== "products" && editable && (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => save(false)} disabled={saving}>
                  {tx("Save draft")}
                </Button>
                <Button onClick={() => save(true)} disabled={saving} iconRight={saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4 rtl:rotate-180" />}>
                  {tx("Save and continue")}
                </Button>
              </div>
            )}
            {step === "products" && (
              <Button onClick={() => go("verification")} iconRight={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}>
                {tx("Continue")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
