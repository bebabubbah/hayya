import "server-only";
import { q } from "./db";
import type { BusinessRow } from "./businesses";
import { productsOf } from "./businesses";

// The documents and pictures a business has submitted, as a reviewer needs to see them.

export interface ReviewDocument {
  id: string;
  url: string;
  purpose: string;
  /** What the file is used as on the application, e.g. "Trade licence" or "Product: Date box". */
  usedAs: string;
  name: string;
  mime: string;
  size: number;
  private: boolean;
  uploadedAt: string;
  /** false when the stored bytes don't match the recorded type (a damaged upload) */
  readable: boolean;
  /** the licence currently on the application (older licence uploads are listed too) */
  current: boolean;
}

export interface MissingDocument {
  usedAs: string;
  url: string;
}

const SIGS: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8,
  "image/png": (b) => b[0] === 0x89 && b.subarray(1, 4).toString() === "PNG",
  "image/webp": (b) => b.subarray(0, 4).toString() === "RIFF",
  "application/pdf": (b) => b.subarray(0, 5).toString() === "%PDF-",
};

export async function filesOfBusiness(b: BusinessRow): Promise<{ files: ReviewDocument[]; missing: MissingDocument[] }> {
  const products = await productsOf(b.id);
  const uses = new Map<string, string>();
  const want: { url: string; usedAs: string }[] = [];
  const add = (url: string, usedAs: string) => {
    if (!url) return;
    want.push({ url, usedAs });
    uses.set(url.split("/").pop()!, uses.has(url.split("/").pop()!) ? `${uses.get(url.split("/").pop()!)}, ${usedAs}` : usedAs);
  };
  add(b.verification.licenceFile, "Trade licence");
  add(b.profile.logo, "Logo");
  add(b.profile.cover, "Cover picture");
  for (const p of products) p.data.images.forEach((u, i) => add(u, `Product: ${p.data.name}${p.data.images.length > 1 ? ` (${i + 1})` : ""}`));

  // every licence upload by the owner, plus every file the application points to
  const ids = [...uses.keys()];
  const rows = await q<{ id: string; purpose: string; mime: string; size: number; private: boolean; name: string | null; created_at: string; head: string }>(
    `select id, purpose, mime, size, private, name, created_at, substr(b64, 1, 16) as head from hayya_files
     where owner_id = $1 and (purpose = 'licence' or id = any($2::text[])) order by created_at desc`,
    [b.owner_id, ids],
  );
  const found = new Set(rows.map((r) => r.id));
  const files: ReviewDocument[] = rows.map((r) => {
    const head = Buffer.from(r.head, "base64");
    return {
      id: r.id,
      url: `/api/files/${r.id}`,
      purpose: r.purpose,
      usedAs: uses.get(r.id) ?? (r.purpose === "licence" ? "Earlier licence upload (replaced)" : "Not used on the application"),
      name: r.name || `${r.purpose}-${r.id.slice(2, 8)}.${r.mime === "application/pdf" ? "pdf" : r.mime.split("/")[1]}`,
      mime: r.mime,
      size: Number(r.size),
      private: r.private,
      uploadedAt: new Date(r.created_at).toISOString(),
      readable: Number(r.size) > 0 && (SIGS[r.mime]?.(head) ?? false),
      current: `/api/files/${r.id}` === b.verification.licenceFile,
    };
  });
  // documents first, then pictures
  files.sort((x, y) => Number(y.purpose === "licence") - Number(x.purpose === "licence") || Number(y.current) - Number(x.current));
  const missing = want.filter((w) => !found.has(w.url.split("/").pop()!)).map((w) => ({ usedAs: w.usedAs, url: w.url }));
  return { files, missing };
}
