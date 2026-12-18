import type { NextRequest } from "next/server";
import { currentAccount, handle, HttpError } from "@/lib/server/auth";
import { one } from "@/lib/server/db";

export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  if (!/^f-[0-9a-f]{16}$/.test(id)) throw new HttpError(404, "Not found.");
  const f = await one<{ owner_id: string; private: boolean; mime: string; b64: string; name: string | null }>(`select owner_id, private, mime, b64, name from hayya_files where id = $1`, [id]);
  if (!f) throw new HttpError(404, "Not found.");
  if (f.private) {
    const me = await currentAccount(req);
    // private files (trade licences) never leave Hayya except to their owner and administrators
    if (!me || (me.id !== f.owner_id && !me.isAdmin)) throw new HttpError(404, "Not found.");
  }
  const download = req.nextUrl.searchParams.get("download") === "1";
  const ext = f.mime === "application/pdf" ? "pdf" : f.mime.split("/")[1];
  const fileName = (f.name || `hayya-${id}.${ext}`).replace(/[^\w .()-]/g, "_");
  return new Response(new Uint8Array(Buffer.from(f.b64, "base64")), {
    headers: {
      "Content-Type": f.mime,
      // inline for previews on Hayya's own pages, attachment when the reviewer asks to download
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${fileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'",
      "Cache-Control": f.private ? "private, no-store" : "public, max-age=31536000, immutable",
    },
  });
});
