import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";

// Uploads. The browser resizes photos before sending them; the server checks the real file type from its first
// bytes, its size, and how many files the account already has. Licence copies are private: only their owner and
// Hayya's administrators can open them.

const PURPOSES = { logo: false, cover: false, product: false, sighting: false, licence: true } as const;
type Purpose = keyof typeof PURPOSES;
const MAX_BYTES = { image: 1_500_000, licence: 3_000_000 };
const MAX_FILES = 120;

function sniff(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.length > 5 && buf.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  return null;
}

export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  rateLimit(req, "upload", 40);
  const b = await readJson(req);
  const purpose = b.purpose as Purpose;
  if (!(purpose in PURPOSES)) throw new HttpError(400, "Unknown upload purpose.");
  const data = typeof b.data === "string" ? b.data.replace(/^data:[^;]+;base64,/, "") : "";
  if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) throw new HttpError(400, "Send the file as base64.");
  const buf = Buffer.from(data, "base64");
  const mime = sniff(buf);
  const isPdf = mime === "application/pdf";
  if (!mime || (isPdf && purpose !== "licence")) throw new HttpError(415, purpose === "licence" ? "Upload a PDF, JPG, PNG or WebP file." : "Upload a JPG, PNG or WebP image.");
  const max = purpose === "licence" ? MAX_BYTES.licence : MAX_BYTES.image;
  if (buf.length > max) throw new HttpError(413, `That file is too large (max ${Math.round(max / 1_000_000 * 10) / 10} MB).`);
  const count = await one<{ n: string }>(`select count(*)::int as n from hayya_files where owner_id = $1`, [me.id]);
  if (Number(count?.n ?? 0) >= MAX_FILES) throw new HttpError(429, "You've reached the upload limit for one account. Remove unused photos first.");
  const id = newRecordId("f");
  // the original file name, kept only so reviewers can tell documents apart (never used as a path)
  const name = typeof b.name === "string" ? b.name.replace(/[^\p{L}\p{N} ._()-]/gu, "").trim().slice(0, 80) : "";
  await q(`insert into hayya_files (id, owner_id, purpose, private, mime, size, b64, name) values ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, me.id, purpose, PURPOSES[purpose], mime, buf.length, buf.toString("base64"), name || null]);
  return json({ id, url: `/api/files/${id}`, mime, size: buf.length, private: PURPOSES[purpose] }, 201);
});
