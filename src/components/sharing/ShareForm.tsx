"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ImagePlus, Leaf, Lock, Mic, Paperclip, Square, Trash2 } from "lucide-react";
import { useHayya, currentUserId } from "@/store/useHayya";
import { userById } from "@/data/users";
import { BRANCHES, branchOf, type Contribution, type ContactMethod, type Identity, type ShareCategory } from "@/data/sharing";
import type { Area } from "@/lib/types";
import { putMedia, resizeImage } from "@/lib/media";
import { useT, type Key, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { pageClass, PageHeader } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { BranchIcon, BranchTag, LangTag, ModStatus, UserText } from "./parts";

const AREAS: Area[] = ["Liwa", "Madinat Zayed", "Mirfa", "Ruwais", "Ghayathi", "Sila", "Sir Bani Yas", "Delma", "Jebel Dhanna"];
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO = 5 * 1024 * 1024;
const MAX_AUDIO = 1024 * 1024;
const MAX_SECONDS = 60;

type Errors = Partial<Record<"title" | "description" | "permission" | "photo" | "audio" | "submit", string>>;

function Check({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-2.5 text-[14px]">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-[#6f7a3a]" />
        <span>{children}</span>
      </label>
      {error && <p className="ms-7 mt-1 text-[12px] font-medium text-red-700">{error}</p>}
    </div>
  );
}

function Radio<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => (
        <label key={o.id} className={cx("cursor-pointer rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-terra-100", value === o.id ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink-2 hover:border-line-strong")}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
          {tx(o.label)}
        </label>
      ))}
    </div>
  );
}

export function ShareForm() {
  const { t, lang: uiLang } = useT();
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const me = currentUserId(role, accountId);
  const user = userById(me);
  const fullName = user?.name ?? "";
  const submit = useHayya((s) => s.submitContribution);

  const [category, setCategory] = useState<ShareCategory>("knowledge");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [lang, setLang] = useState<"en" | "ar">(uiLang);
  const [community, setCommunity] = useState<string>("");
  const [identity, setIdentity] = useState<Identity>("first");
  const [contact, setContact] = useState<ContactMethod>("inapp");
  const [consent, setConsent] = useState({ name: true, photo: true, audio: true, location: true });
  const [roots, setRoots] = useState(false);
  const [honours, setHonours] = useState("");
  const [permission, setPermission] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [audio, setAudio] = useState<{ blob: Blob; url: string; sec?: number } | null>(null);
  const [rec, setRec] = useState<{ started: number; s: number } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [canRecord, setCanRecord] = useState(false);
  useEffect(() => queueMicrotask(() => setCanRecord(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia)), []);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Contribution | null>(null);

  // free object URLs and the microphone when leaving
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      recorder.current?.stream.getTracks().forEach((tr) => tr.stop());
    },
    [],
  );
  const track = (b: Blob) => {
    const u = URL.createObjectURL(b);
    urls.current.push(u);
    return u;
  };

  // recording timer; stops at the limit
  useEffect(() => {
    if (!rec) return;
    const id = window.setInterval(() => {
      const s = Math.floor((Date.now() - rec.started) / 1000);
      if (s >= MAX_SECONDS) recorder.current?.stop();
      else setRec((r) => (r ? { ...r, s } : r));
    }, 250);
    return () => window.clearInterval(id);
  }, [rec]);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setErrors((e) => ({ ...e, photo: t("form.errPhotoType") }));
    if (file.size > MAX_PHOTO) return setErrors((e) => ({ ...e, photo: t("form.errPhotoSize") }));
    setErrors((e) => ({ ...e, photo: undefined }));
    setPhotoBusy(true);
    try {
      const blob = await resizeImage(file);
      setPhoto({ blob, url: track(blob) });
    } catch {
      setErrors((e) => ({ ...e, photo: t("form.errPhotoType") }));
    } finally {
      setPhotoBusy(false);
    }
  };

  const onAudioFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) return setErrors((e) => ({ ...e, audio: t("form.errAudioType") }));
    if (file.size > MAX_AUDIO) return setErrors((e) => ({ ...e, audio: t("form.errAudioSize") }));
    setErrors((e) => ({ ...e, audio: undefined }));
    setAudio({ blob: file, url: track(file) });
  };

  const startRec = async () => {
    setErrors((e) => ({ ...e, audio: undefined }));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      const chunks: Blob[] = [];
      const started = Date.now();
      mr.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
      mr.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setRec(null);
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        if (blob.size > MAX_AUDIO) return setErrors((e) => ({ ...e, audio: t("form.errAudioSize") }));
        setAudio({ blob, url: track(blob), sec: Math.min(MAX_SECONDS, Math.round((Date.now() - started) / 1000)) });
      };
      recorder.current = mr;
      mr.start();
      setRec({ started, s: 0 });
    } catch {
      setErrors((e) => ({ ...e, audio: t("form.errMic") }));
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Errors = {};
    if (title.trim().length < 4) errs.title = t("form.errTitle");
    if (description.trim().length < 20) errs.description = t("form.errDesc");
    if (!permission) errs.permission = t("form.errPermission");
    setErrors(errs);
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    setBusy(true);
    try {
      const photoRef = photo ? await putMedia(photo.blob) : undefined;
      const audioRef = audio ? await putMedia(audio.blob) : undefined;
      const c = submit({
        title: title.trim(),
        description: description.trim(),
        category,
        lang,
        contributorId: me,
        contributorName: fullName,
        identity,
        community: community || undefined,
        photo: photoRef ? { src: photoRef } : undefined,
        audio: audioRef ? { src: audioRef, durationSec: audio?.sec } : undefined,
        consent: { ...consent, name: identity !== "anonymous" && consent.name, permission },
        contact,
        roots: roots || undefined,
        honours: roots && honours.trim() ? honours.trim() : undefined,
      });
      setDone(c);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrors({ submit: t("form.errStorage") });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setDone(null);
    setTitle("");
    setDescription("");
    setPhoto(null);
    setAudio(null);
    setRoots(false);
    setHonours("");
    setPermission(false);
    setErrors({});
  };

  return (
    <div className={cx(pageClass, "pb-16")}>
      <Link href="/ghaf/sharing" className="mb-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {t("share.title")}
      </Link>
      <PageHeader eyebrow={t("share.kicker")} title={t("form.title")} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {done ? (
          <section className="rounded-[28px] border border-olive-400/40 bg-white p-6 sm:p-8" aria-live="polite">
            <CheckCircle2 className="h-9 w-9 text-olive-500" aria-hidden />
            <h2 className="mt-3 type-section">{t("form.doneTitle")}</h2>
            <p className="mt-2 text-[15px] text-ink-2">{t("form.doneBody", { branch: t(branchOf(done.category).label) })}</p>
            {done.flags.length > 0 && <p className="mt-3 rounded-xl bg-sand-50 p-3 text-[13.5px] text-ink-2">{t("form.doneFlags", { flags: done.flags.map((f) => t(`flag.${f}` as Key)).join(" · ") })}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={reset}>{t("form.again")}</Button>
              <LinkButton href="/ghaf/sharing" variant="secondary">
                {t("form.toCircle")}
              </LinkButton>
            </div>
          </section>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 rounded-[28px] border border-line bg-white p-5 sm:p-7">
            <p className="text-[12.5px] text-ink-3">{t("form.signedAs", { name: fullName })}</p>
            {Object.keys(errors).some((k) => errors[k as keyof Errors]) && <p className="rounded-xl bg-red-50 p-3 text-[13px] font-medium text-red-700">{errors.submit ?? t("form.errors")}</p>}

            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold">{t("form.category")}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {BRANCHES.map((b) => (
                  <label key={b.id} className={cx("flex cursor-pointer gap-3 rounded-2xl border p-3 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-terra-100", category === b.id ? "border-ink bg-sand-50" : "border-line hover:border-line-strong")}>
                    <input type="radio" name="category" value={b.id} checked={category === b.id} onChange={() => setCategory(b.id)} className="sr-only" />
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: `${b.tint}40` }}>
                      <BranchIcon cat={b.id} className="h-4.5 w-4.5" />
                    </span>
                    <span>
                      <span className="block font-semibold">{t(b.label)}</span>
                      <span className="block text-[12.5px] leading-snug text-ink-2">{t(b.desc)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Field label={t("form.fLang")}>
              <Radio name="lang" value={lang} onChange={setLang} options={[{ id: "en", label: t("lang.en") }, { id: "ar", label: t("lang.ar") }]} />
            </Field>

            <Input label={t("form.fTitle")} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("form.fTitlePh")} maxLength={90} error={errors.title} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} />
            <Textarea label={t("form.fDesc")} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("form.fDescPh")} rows={5} maxLength={1500} error={errors.description} hint={t("form.privacy")} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} />

            <Select label={`${t("form.fCommunity")} (${t("common.optional")})`} hint={t("form.fCommunityHint")} value={community} onChange={(e) => setCommunity(e.target.value)}>
              <option value="">{t("form.noArea")}</option>
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {t(`area.${a}` as Key)}
                </option>
              ))}
            </Select>

            {/* photo */}
            <Field label={`${t("form.fPhoto")} (${t("common.optional")})`} hint={t("form.fPhotoHint")} error={errors.photo}>
              {photo ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt="" className="h-24 w-32 rounded-xl object-cover" />
                  <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} onClick={() => setPhoto(null)}>
                    {t("form.removePhoto")}
                  </Button>
                </div>
              ) : (
                <label className="inline-flex h-11 cursor-pointer items-center gap-2 self-start rounded-xl border border-dashed border-line-strong px-4 text-[13.5px] font-semibold text-ink-2 hover:border-ink has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-terra-100">
                  <ImagePlus className="h-4 w-4" aria-hidden />
                  {photoBusy ? t("form.preparing") : t("form.choosePhoto")}
                  <input type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" onChange={(e) => void onPhoto(e.target.files?.[0])} />
                </label>
              )}
            </Field>

            {/* audio */}
            <Field label={`${t("form.fAudio")} (${t("common.optional")})`} hint={t("form.fAudioHint")} error={errors.audio}>
              {audio ? (
                <div className="flex flex-wrap items-center gap-3">
                  <audio controls src={audio.url} className="max-w-full" />
                  <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} onClick={() => setAudio(null)}>
                    {t("form.removeAudio")}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {rec ? (
                    <Button size="sm" variant="secondary" icon={<Square className="h-3.5 w-3.5" />} onClick={() => recorder.current?.stop()}>
                      {t("form.stop")} · {t("form.recording", { s: rec.s })}
                    </Button>
                  ) : (
                    canRecord && (
                      <Button size="sm" variant="secondary" icon={<Mic className="h-4 w-4" />} onClick={() => void startRec()}>
                        {t("form.record")}
                      </Button>
                    )
                  )}
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-line-strong px-3.5 text-[13px] font-semibold text-ink-2 hover:border-ink has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-terra-100">
                    <Paperclip className="h-3.5 w-3.5" aria-hidden />
                    {t("form.attachAudio")}
                    <input type="file" accept="audio/*" className="sr-only" onChange={(e) => onAudioFile(e.target.files?.[0])} />
                  </label>
                </div>
              )}
            </Field>

            <Field label={t("form.fIdentity")}>
              <Radio
                name="identity"
                value={identity}
                onChange={setIdentity}
                options={[
                  { id: "full", label: t("form.idFull", { name: fullName }) },
                  { id: "first", label: t("form.idFirst", { name: fullName.split(" ")[0] }) },
                  { id: "anonymous", label: t("form.idAnon") },
                ]}
              />
            </Field>

            <Field label={t("form.fContact")}>
              <Radio name="contact" value={contact} onChange={setContact} options={[{ id: "inapp", label: t("contact.inapp") }, { id: "moderator", label: t("contact.moderator") }]} />
            </Field>

            <fieldset className="flex flex-col gap-2 rounded-2xl bg-sand-50 p-4">
              <legend className="sr-only">{t("form.fConsent")}</legend>
              <p className="flex items-center gap-1.5 text-[13px] font-semibold">
                <Lock className="h-3.5 w-3.5" aria-hidden />
                {t("form.fConsent")}
              </p>
              {identity !== "anonymous" && (
                <Check checked={consent.name} onChange={(v) => setConsent((c) => ({ ...c, name: v }))}>
                  {t("form.cName")}
                </Check>
              )}
              {photo && (
                <Check checked={consent.photo} onChange={(v) => setConsent((c) => ({ ...c, photo: v }))}>
                  {t("form.cPhoto")}
                </Check>
              )}
              {audio && (
                <Check checked={consent.audio} onChange={(v) => setConsent((c) => ({ ...c, audio: v }))}>
                  {t("form.cAudio")}
                </Check>
              )}
              {community && (
                <Check checked={consent.location} onChange={(v) => setConsent((c) => ({ ...c, location: v }))}>
                  {t("form.cLocation")}
                </Check>
              )}
            </fieldset>

            <div className="flex flex-col gap-2">
              <Check checked={roots} onChange={setRoots}>
                {t("form.roots")}
              </Check>
              {roots && <Input label={t("form.rootsFor")} value={honours} onChange={(e) => setHonours(e.target.value)} placeholder={t("form.rootsForPh")} maxLength={120} className="ms-7" />}
            </div>

            <Check checked={permission} onChange={setPermission} error={errors.permission}>
              {t("form.permission")}
            </Check>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button type="submit" disabled={busy || !!rec} icon={<Leaf className="h-4 w-4" />}>
                {busy ? t("form.saving") : t("form.submit")}
              </Button>
            </div>
          </form>
        )}

        <MyContributions me={me} />
      </div>
    </div>
  );
}

function MyContributions({ me }: { me: string }) {
  const { t, date } = useT();
  const mine = useHayya((s) => s.contributions).filter((c) => c.contributorId === me);
  return (
    <aside id="mine" className="scroll-mt-24 self-start rounded-[28px] border border-line bg-white p-5 lg:sticky lg:top-24">
      <h2 className="font-display text-[20px] font-semibold">{t("share.mine")}</h2>
      <p className="mt-1 text-[12.5px] text-ink-3">{t("share.mineNote")}</p>
      {mine.length === 0 ? (
        <p className="mt-4 text-[14px] text-ink-2">{t("share.mineEmpty")}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {mine.map((c) => (
            <li key={c.id} className="rounded-2xl border border-line p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <BranchTag cat={c.category} />
                <ModStatus s={c.status} />
              </div>
              <UserText lang={c.lang} className="mt-1.5 font-semibold leading-snug">
                {tx(c.title)}
              </UserText>
              <div className="mt-1 flex flex-wrap gap-x-3 text-[12px] text-ink-3">
                <span>{t("mod.submitted", { date: date(c.submittedAt, { day: "numeric", month: "short" }) })}</span>
                <LangTag lang={c.lang} />
              </div>
              {c.moderatorNote && <p className="mt-1.5 rounded-lg bg-sand-50 p-2 text-[12.5px] text-ink-2">{t("share.modNote", { note: c.moderatorNote })}</p>}
              {c.status === "Approved" && (
                <p className="mt-1.5 text-[12.5px] text-olive-600">
                  {t("share.leafGrowing")}{" "}
                  <Link href={`/ghaf/sharing?c=${c.id}`} className="font-semibold underline">
                    {t("share.details")}
                  </Link>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
