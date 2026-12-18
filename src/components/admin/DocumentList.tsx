"use client";

import { useState } from "react";
import { AlertTriangle, Download, Eye, FileText, Image as ImageIcon, Lock } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { ago } from "./kit";

export interface ReviewDocument {
  id: string;
  url: string;
  purpose: string;
  usedAs: string;
  name: string;
  mime: string;
  size: number;
  private: boolean;
  uploadedAt: string;
  readable: boolean;
  current: boolean;
}

const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);
const typeLabel = (mime: string) => (mime === "application/pdf" ? "PDF" : mime.startsWith("image/") ? mime.slice(6).toUpperCase() : mime);

/**
 * Every file the business uploaded, with preview and download. Files are served by /api/files, which checks
 * the moderator's session, so private documents never get a public link.
 */
export function DocumentList({ files, missing }: { files: ReviewDocument[]; missing: { usedAs: string; url: string }[] }) {
  const [open, setOpen] = useState<ReviewDocument | null>(null);
  const licences = files.filter((f) => f.purpose === "licence");
  const others = files.filter((f) => f.purpose !== "licence");
  return (
    <div className="grid gap-4">
      <p className="flex items-center gap-1.5 text-[12.5px] text-ink-3">
        <Lock className="h-3.5 w-3.5" /> {tx("Licence files are private: only the business and moderators can open them.")}
      </p>
      {missing.length > 0 && (
        <ul className="grid gap-1.5 rounded-xl bg-red-50 p-3 text-[13px] text-red-700">
          {missing.map((m) => (
            <li key={m.url} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {tx("Missing file: {v0}. The business needs to upload it again.", { v0: tx(m.usedAs) })}
            </li>
          ))}
        </ul>
      )}
      <Group title="Verification documents" files={licences} empty="No licence uploaded." onOpen={setOpen} />
      <Group title="Logo, cover and product photos" files={others} empty="No photos uploaded." onOpen={setOpen} />
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} size="xl">
        {open &&
          (open.mime === "application/pdf" ? (
            <iframe src={open.url} title={open.name} className="h-[70vh] w-full rounded-xl border border-line bg-white" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private files are served by our own API, not the image optimiser
            <img src={open.url} alt={open.name} className="mx-auto max-h-[70vh] rounded-xl" />
          ))}
      </Modal>
    </div>
  );
}

function Group({ title, files, empty, onOpen }: { title: string; files: ReviewDocument[]; empty: string; onOpen: (f: ReviewDocument) => void }) {
  return (
    <div>
      <h3 className="mb-2 text-[13px] font-semibold text-ink-2">{tx(title)}</h3>
      {files.length === 0 ? (
        <p className="text-[13px] text-ink-3">{tx(empty)}</p>
      ) : (
        <ul className="grid gap-2">
          {files.map((f) => (
            <li key={f.id} className={cx("flex flex-wrap items-center gap-3 rounded-xl border p-2.5", f.readable ? "border-line" : "border-red-200 bg-red-50/50")}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sand-100 text-ink-2">{f.mime === "application/pdf" ? <FileText className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-ink" dir="auto">
                  {f.name}
                </p>
                <p className="text-[12px] text-ink-3">
                  {tx(f.usedAs)} · {typeLabel(f.mime)} · {kb(f.size)} · {ago(f.uploadedAt)}
                  {!f.current && ` · ${tx("older upload")}`}
                </p>
                {!f.readable && (
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold text-red-700">
                    <AlertTriangle className="h-3.5 w-3.5" /> {tx("This file looks damaged or isn't what its type says. Ask for a new copy.")}
                  </p>
                )}
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onOpen(f)} disabled={!f.readable} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[12.5px] font-semibold text-ink hover:bg-sand-50 disabled:opacity-40">
                  <Eye className="h-3.5 w-3.5" /> {tx("Preview")}
                </button>
                <a href={`${f.url}?download=1`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[12.5px] font-semibold text-ink hover:bg-sand-50">
                  <Download className="h-3.5 w-3.5" /> {tx("Download")}
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
