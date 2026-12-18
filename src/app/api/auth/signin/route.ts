import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { accountByEmail, handle, HttpError, isAdminEmail, noStore, rateLimit, readJson, setSession, verifyPassword } from "@/lib/server/auth";

export const POST = handle(async (req: NextRequest) => {
  rateLimit(req, "signin", 12);
  const b = await readJson(req);
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const password = typeof b.password === "string" ? b.password : "";
  const a = email ? await accountByEmail(email) : null;
  // the same answer whether the email or the password is wrong
  if (!a || !(await verifyPassword(password, a.pass_hash))) throw new HttpError(401, "That email and password don't match an account.");
  const res = NextResponse.json({ account: { id: a.id, email: a.email, kind: a.kind, name: a.name, emirate: a.emirate, area: a.area, isAdmin: isAdminEmail(a.email), joined: new Date(a.created_at).toISOString().slice(0, 10) } }, { headers: noStore });
  setSession(res, a.id);
  return res;
});
