"use client";

import dynamic from "next/dynamic";
import { useState, type ChangeEvent } from "react";
import { Bot, Check, ImagePlus, Loader2, MapPin, ShieldAlert, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Photo } from "@/components/ui/Photo";
import { AIBadge, StatusPill } from "@/components/ui/trust";
import { toast } from "@/components/ui/Toast";
import { uid, useHayya } from "@/store/useHayya";
import { moderateSighting } from "@/lib/ai/demo";
import type { AICheck, Area, LatLng, Sighting, SightingCategory } from "@/lib/types";
import { HOME, cx, distanceKm } from "@/lib/format";
import { demoAccounts } from "@/data/users";
import { tx } from "@/lib/i18n";

const LeafletMap = dynamic(() => import("./LeafletMap"), { ssr: false, loading: () => <div className="h-full w-full skeleton" /> });

const categories: SightingCategory[] = ["Sky & weather", "Wildlife", "Landscape", "Photo spot", "Pop-up", "Gathering", "New business"];
const demoImages = [
  { src: "/images/sunset.jpg", label: "Sunset" },
  { src: "/images/rainbow.jpg", label: "Rainbow" },
  { src: "/images/fog.jpg", label: "Fog" },
  { src: "/images/camels.jpg", label: "Camels" },
  { src: "/images/popup.jpg", label: "Pop-up" },
  { src: "/images/flamingo.jpg", label: "Birds" },
];

const towns: { area: Area; c: LatLng }[] = [
  { area: "Liwa", c: [23.14, 53.78] },
  { area: "Madinat Zayed", c: [23.652, 53.7046] },
  { area: "Mirfa", c: [24.1, 53.48] },
  { area: "Ruwais", c: [24.11, 52.73] },
  { area: "Ghayathi", c: [23.9, 52.8] },
  { area: "Sila", c: [24.07, 51.75] },
  { area: "Sir Bani Yas", c: [24.32, 52.6] },
  { area: "Delma", c: [24.48, 52.31] },
];
const nearestArea = (c: LatLng) => towns.reduce((best, t) => (distanceKm(t.c, c) < distanceKm(best.c, c) ? t : best)).area;

async function compress(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, 900 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function SightingForm({ open, onClose, onSubmitted }: { open: boolean; onClose: () => void; onSubmitted: (id: string) => void }) {
  const sightings = useHayya((s) => s.sightings);
  const submit = useHayya((s) => s.submitSighting);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<SightingCategory>("Sky & weather");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string>(demoImages[0].src);
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [check, setCheck] = useState<AICheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [uploading, setUploading] = useState(false);

  const reset = () => {
    setTitle("");
    setDescription("");
    setCategory("Sky & weather");
    setImage(demoImages[0].src);
    setCoords(null);
    setErrors({});
    setCheck(null);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErrors((x) => ({ ...x, image: "Please choose an image file." }));
    if (f.size > 12 * 1024 * 1024) return setErrors((x) => ({ ...x, image: "That image is over 12 MB." }));
    setUploading(true);
    try {
      setImage(await compress(f));
      setErrors((x) => ({ ...x, image: "" }));
    } catch {
      setErrors((x) => ({ ...x, image: "Couldn't read that image." }));
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (title.trim().length < 4) e.title = "Give it a short title (at least 4 characters).";
    if (description.trim().length < 10) e.description = "Add a sentence so others know what to look for.";
    if (!coords) e.coords = "Tap the map to place your sighting.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const runCheck = () => {
    if (!validate() || !coords) return;
    setChecking(true);
    setTimeout(() => {
      setCheck(moderateSighting({ title, description, category, coords, submittedAt: new Date().toISOString() }, sightings));
      setChecking(false);
    }, 650);
  };

  const finalSubmit = () => {
    if (!check || !coords) return;
    const sensitive = check.sensitive;
    // Blur sensitive locations to a ~5 km grid before anything is stored.
    const stored: LatLng = sensitive ? [Math.round(coords[0] * 20) / 20, Math.round(coords[1] * 20) / 20] : coords;
    const s: Sighting = {
      id: uid("s"),
      title: title.trim(),
      category,
      image,
      description: description.trim(),
      coords: stored,
      precision: sensitive ? "approximate" : "exact",
      area: nearestArea(coords),
      submittedBy: demoAccounts.member.userId,
      submittedAt: new Date().toISOString(),
      status: "Pending review",
      trust: "Community submitted",
      confirmations: 0,
      aiCheck: check,
    };
    submit(s);
    toast(tx("Sent for review"));
    onSubmitted(s.id);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={tx("Share a discovery")}
      footer={
        check ? (
          <>
            <Button variant="ghost" onClick={() => setCheck(null)}>
              {tx("Edit")}
            </Button>
            <Button onClick={finalSubmit} icon={<Check className="h-4 w-4" />}>
              {tx("Submit for review")}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              {tx("Cancel")}
            </Button>
            <Button onClick={runCheck} disabled={checking || uploading} icon={checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}>
              {checking ? tx("Checking…") : tx("Check & continue")}
            </Button>
          </>
        )
      }
    >
      {check ? (
        <div className="grid gap-5 md:grid-cols-[240px_1fr]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand-100 md:aspect-square">
            <Photo src={image} alt={title} sizes="240px" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status="Pending review" />
              <AIBadge source={check.source} />
            </div>
            <h3 className="mt-2 text-lg font-semibold">{tx(title)}</h3>
            <p className="text-sm text-ink-2">{tx(description)}</p>
            <div className="mt-4 rounded-2xl border border-line bg-white p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Bot className="h-4 w-4 text-saffron-500" /> {tx("Moderation assistant pre-check")}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                <dt className="text-ink-3">{tx("Suggested category")}</dt>
                <dd className="font-semibold">
                  {check.suggestedCategory}
                  {check.suggestedCategory !== category && (
                    <button type="button" className="ms-2 text-terra-600 underline" onClick={() => setCategory(check.suggestedCategory)}>
                      {tx("use this")}
                    </button>
                  )}
                </dd>
                <dt className="text-ink-3">{tx("Recommendation")}</dt>
                <dd className="font-semibold">{tx(check.recommendation)}</dd>
                <dt className="text-ink-3">{tx("Location shown publicly")}</dt>
                <dd className="font-semibold">{check.sensitive ? tx("Blurred to ~5 km area") : tx("Exact pin")}</dd>
              </dl>
              {check.flags.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {check.flags.map((f) => (
                    <li key={f} className="flex items-start gap-2 rounded-lg bg-saffron-50 px-2.5 py-1.5 text-[12.5px] text-ink">
                      {f.startsWith("Sensitive") ? <ShieldAlert className="mt-0.5 h-3.5 w-3.5 text-olive-600" /> : <TriangleAlert className="mt-0.5 h-3.5 w-3.5 text-saffron-500" />}
                      {tx(f)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-lg bg-olive-50 px-2.5 py-1.5 text-[12.5px] text-olive-600">{tx("No issues found.")}</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <Input label={tx("Title")} placeholder={tx("e.g. Fog rolling over the dunes")} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} error={errors.title} />
            <Select label={tx("Category")} value={category} onChange={(e) => setCategory(e.target.value as SightingCategory)}>
              {categories.map((c) => (
                <option key={c}>{tx(c)}</option>
              ))}
            </Select>
            <Textarea label={tx("What did you see?")} rows={3} placeholder={tx("What, when, any tips…")} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} error={errors.description} />
            <div>
              <p className="mb-1.5 text-[13px] font-semibold">{tx("Photo")}</p>
              <div className="grid grid-cols-4 gap-2">
                <label className={cx("flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line-strong bg-white text-[11px] font-semibold text-ink-2 hover:border-terra-400", image.startsWith("data:") && "border-terra-500")}>
                  {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                  {tx("Upload")}
                  <input type="file" accept="image/*" className="sr-only" onChange={onFile} />
                </label>
                {(image.startsWith("data:") ? [{ src: image, label: "Your photo" }, ...demoImages.slice(0, 2)] : demoImages.slice(0, 3)).map((d) => (
                  <button
                    key={d.src.slice(0, 40)}
                    type="button"
                    onClick={() => setImage(d.src)}
                    aria-label={tx("Use {v0} image", { v0: tx(d.label) })}
                    className={cx("relative aspect-square overflow-hidden rounded-xl ring-offset-2", image === d.src && "ring-2 ring-terra-500")}
                  >
                    <Photo src={d.src} alt={tx(d.label)} sizes="90px" />
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[12px] text-ink-3">{errors.image || "Upload your own, or use a demo image for the prototype."}</p>
            </div>
          </div>
          <div className="flex flex-col">
            <p className="mb-1.5 flex items-center justify-between text-[13px] font-semibold">
              {tx("Location")}
              <button type="button" className="text-[12px] font-semibold text-terra-600" onClick={() => setCoords(HOME)}>
                {tx("Use my demo location")}
              </button>
            </p>
            <div className={cx("relative h-[300px] overflow-hidden rounded-2xl border md:h-full md:min-h-[320px]", errors.coords ? "border-red-400" : "border-line")}>
              <LeafletMap markers={[]} onPick={setCoords} picked={coords} className="h-full w-full" center={[23.5, 53.4]} zoom={7} />
              <div className="pointer-events-none absolute start-2 top-2 z-[500] rounded-lg bg-white/95 px-2.5 py-1.5 text-[12px] font-semibold shadow-card">
                <MapPin className="me-1 inline h-3.5 w-3.5 text-terra-500" />
                {coords ? tx("{v0}, {v1} · near {v2}", { v0: coords[0].toFixed(3), v1: coords[1].toFixed(3), v2: nearestArea(coords) }) : tx("Tap the map to place your pin")}
              </div>
            </div>
            <p className="mt-1.5 text-[12px] text-ink-3">{errors.coords || "Wildlife locations are automatically blurred to protect animals."}</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
