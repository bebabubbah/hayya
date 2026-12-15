"use client";

import { useRef, useState } from "react";
import { ImagePlus, Lock, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { DemoTag } from "@/components/ui/trust";
import { useHayya, uid } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { GHAF_CATEGORIES, MEMORY_KINDS, type Attribution, type GhafCategory, type GhafMemory, type MemoryKind, type MemoryPrivacy } from "@/data/ghaf";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** Resize and re-encode an uploaded photo in the browser (also strips camera metadata such as GPS). */
async function compressImage(file: File, max = 960, quality = 0.72): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Phone numbers, emails and coordinates should never be published with a memory.
const PRIVATE_PATTERNS: [RegExp, string][] = [
  [/(\+?971|\b05\d)[\s-]?\d{2,3}[\s-]?\d{3,4}/, "a phone number"],
  [/[\w.+-]+@[\w-]+\.[\w.]+/, "an email address"],
  [/\b\d{1,2}\.\d{3,}\s*,\s*\d{1,3}\.\d{3,}\b/, "exact coordinates"],
];

export function MemoryForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: GhafMemory | null }) {
  const submitMemory = useHayya((s) => s.submitMemory);
  const me = userById(demoAccounts.member.userId)!;
  const [kind, setKind] = useState<MemoryKind>(editing?.kind ?? "Memory");
  const [category, setCategory] = useState<GhafCategory>(editing?.category ?? "Local Memories");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [image, setImage] = useState<string | undefined>(editing?.image);
  const [imagePublic, setImagePublic] = useState(editing?.imagePublic ?? false);
  const [attribution, setAttribution] = useState<Attribution>(editing?.attribution ?? "First name only");
  const [privacy, setPrivacy] = useState<MemoryPrivacy>(editing?.privacy ?? "Public after review");
  const [consent, setConsent] = useState(editing?.consent ?? { ownWords: false, peopleAgreed: false, noPrivateInfo: false });
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const privateHit = PRIVATE_PATTERNS.find(([re]) => re.test(`${title} ${body}`));
  const errors = {
    title: title.trim().length < 4 ? "Give it a short title." : undefined,
    body: body.trim().length < 30 ? "Tell us a little more (at least 30 characters)." : privateHit ? tx("Please remove {v0} — it can't be published.", { v0: privateHit[1] }) : undefined,
    consent: !consent.ownWords || !consent.noPrivateInfo ? "Please confirm the statements below." : undefined,
  };
  const valid = !errors.title && !errors.body && !errors.consent;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast(tx("That isn't an image"), tx("Choose a JPG or PNG photo."), "warn");
    if (f.size > 12 * 1024 * 1024) return toast(tx("Photo too large"), tx("Please choose a photo under 12 MB."), "warn");
    setBusy(true);
    try {
      setImage(await compressImage(f));
    } catch {
      toast(tx("Couldn't read that photo"), tx("Try a different file."), "warn");
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    setTried(true);
    if (!valid) return;
    const m: GhafMemory = {
      id: editing?.id ?? uid("gm"),
      kind,
      category,
      title: title.trim(),
      body: body.trim(),
      image,
      imagePublic: !!image && imagePublic && consent.peopleAgreed,
      attribution,
      authorName: me.name,
      submittedBy: me.id,
      consent,
      privacy,
      status: "Pending review",
      at: new Date().toISOString(),
      fictional: false,
    };
    if (editing) useHayya.setState((s) => ({ memories: s.memories.map((x) => (x.id === editing.id ? m : x)) }));
    else submitMemory(m);
    toast(tx(editing ? "Resubmitted for review" : "Sent for review"));
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? tx("Edit and resubmit your memory") : tx("Share a memory with the tree")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button onClick={submit} disabled={busy}>
            {editing ? tx("Resubmit for review") : tx("Send for review")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label={tx("What are you sharing?")} value={kind} onChange={(e) => setKind(e.target.value as MemoryKind)}>
            {MEMORY_KINDS.map((k) => (
              <option key={k}>{tx(k)}</option>
            ))}
          </Select>
          <Select label={tx("Category")} value={category} onChange={(e) => setCategory(e.target.value as GhafCategory)}>
            {GHAF_CATEGORIES.map((c) => (
              <option key={c}>{tx(c)}</option>
            ))}
          </Select>
        </div>
        <Input label={tx("Title")} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} error={tried ? errors.title : undefined} placeholder={tx("e.g. Evenings in my grandfather's majlis")} />
        <Textarea
          label={tx("Your story")}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          maxLength={2000}
          error={tried || privateHit ? errors.body : undefined}
          hint={tx("No phone numbers, addresses or nest locations.")}
        />

        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-ink">{tx("Photo (optional)")}</p>
          {image ? (
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={tx("Your selected photo")} className="h-24 w-32 rounded-xl object-cover" />
              <div className="space-y-2">
                <label className="flex items-start gap-2 text-[13px] text-ink-2">
                  <input type="checkbox" className="mt-0.5 accent-terra-500" checked={imagePublic} onChange={(e) => setImagePublic(e.target.checked)} />
                  {tx("Show photo publicly")}
                </label>
                <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setImage(undefined)}>
                  {tx("Remove photo")}
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-sand-400 bg-sand-50 px-4 py-5 text-[13.5px] font-semibold text-ink-2 hover:bg-sand-100"
            >
              <ImagePlus className="h-4 w-4" /> {busy ? tx("Preparing photo…") : tx("Add a photo")}
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">{tx("How should we credit you?")}</legend>
          <div className="flex flex-wrap gap-2">
            {(["Full name", "First name only", "Anonymous"] as Attribution[]).map((a) => (
              <label key={a} className={cx("cursor-pointer rounded-full border px-3 py-1.5 text-[13px] font-semibold", attribution === a ? "border-ink bg-ink text-ivory" : "border-line-strong bg-white text-ink-2")}>
                <input type="radio" name="attribution" value={a} checked={attribution === a} onChange={() => setAttribution(a)} className="sr-only" />
                {a === "Full name" ? me.name : a === "First name only" ? me.name.split(" ")[0] : tx("Anonymous")}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">{tx("Who can see it?")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["Public after review", ""],
                ["Moderators only", ""],
              ] as [MemoryPrivacy, string][]
            ).map(([p]) => (
              <label key={p} className={cx("cursor-pointer rounded-2xl border p-3", privacy === p ? "border-terra-500 bg-terra-50" : "border-line bg-white")}>
                <input type="radio" name="privacy" value={p} checked={privacy === p} onChange={() => setPrivacy(p)} className="sr-only" />
                <span className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                  {p === "Moderators only" && <Lock className="h-3.5 w-3.5" />}
                  {tx(p)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={cx("space-y-2 rounded-2xl border p-3", tried && errors.consent ? "border-red-300 bg-red-50/40" : "border-line bg-sand-50")}>
          <legend className="px-1 text-[13px] font-semibold text-ink">{tx("Before you send")}</legend>
          {(
            [
              ["ownWords", tx("My own words and photos, or I have permission."), true],
              ["noPrivateInfo", tx("No private details or nest locations."), true],
              ["peopleAgreed", tx("Everyone pictured agreed (needed for a public photo)."), false],
            ] as [keyof typeof consent, string, boolean][]
          ).map(([k, label, required]) => (
            <label key={k} className="flex items-start gap-2 text-[13px] text-ink-2">
              <input type="checkbox" className="mt-0.5 accent-terra-500" checked={consent[k]} onChange={(e) => setConsent((c) => ({ ...c, [k]: e.target.checked }))} />
              <span>
                {tx(label)}
                {required && <span className="text-terra-600"> *</span>}
              </span>
            </label>
          ))}
          {tried && errors.consent && <p className="text-[12.5px] font-semibold text-red-700">{errors.consent}</p>}
        </fieldset>
        <DemoTag label="Saved only in this browser" />
      </div>
    </Modal>
  );
}
