import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ACCOUNT_KINDS, accountByEmail, handle, hashPassword, HttpError, isAdminEmail, newAccountId, newRecordId, noStore, rateLimit, readJson, setSession, type AccountKind } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { isAreaOf, isEmirate } from "@/data/uae";
import { hasPersonalInfo } from "@/lib/moderation";
import { emptyProfile, emptyVerification } from "@/lib/business";
import { emptyOrganiserApplication } from "@/lib/roles";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST = handle(async (req: NextRequest) => {
  rateLimit(req, "signup", 10);
  const b = await readJson(req);
  const kind = b.kind as AccountKind;
  const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim() : "";
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const password = typeof b.password === "string" ? b.password : "";
  const emirate = b.emirate;
  const area = typeof b.area === "string" ? b.area : "";
  const businessName = typeof b.businessName === "string" ? b.businessName.replace(/\s+/g, " ").trim() : "";

  const errors: Record<string, string> = {};
  if (!ACCOUNT_KINDS.includes(kind)) errors.kind = "Choose an account type.";
  if (name.length < 2 || name.length > 40) errors.name = "Enter a name of 2 to 40 characters.";
  else if (hasPersonalInfo(name) || /@|https?:|www\./i.test(name)) errors.name = "Leave phone numbers, emails and links out of your name.";
  if (!EMAIL.test(email) || email.length > 120) errors.email = "Enter an email address, like name@example.com.";
  if (password.length < 8 || password.length > 200) errors.password = "Use at least 8 characters.";
  if (!isEmirate(emirate)) errors.emirate = "Choose your emirate.";
  else if (!isAreaOf(emirate, area)) errors.area = "Choose your city or area.";
  if (kind === "business" && (businessName.length < 2 || businessName.length > 60)) errors.businessName = "Enter your business name.";
  if (Object.keys(errors).length) throw new HttpError(400, "Check the highlighted fields.", { errors });

  if (await accountByEmail(email)) throw new HttpError(409, "An account with this email already exists. Sign in instead.", { errors: { email: "An account with this email already exists." } });

  const id = newAccountId();
  try {
    await q(`insert into hayya_accounts (id, email, pass_hash, kind, name, emirate, area) values ($1, $2, $3, $4, $5, $6, $7)`, [id, email, await hashPassword(password), kind, name, emirate, area]);
  } catch (e) {
    if (String((e as Error).message).includes("duplicate")) throw new HttpError(409, "An account with this email already exists. Sign in instead.");
    throw e;
  }
  if (kind === "business") {
    // the business starts as a draft application; its location defaults to where the owner said they are
    const profile = { ...emptyProfile(), name: businessName, emirate, area };
    await q(`insert into hayya_businesses (id, owner_id, status, profile, verification) values ($1, $2, 'draft', $3::jsonb, $4::jsonb)`, [newRecordId("biz"), id, JSON.stringify(profile), JSON.stringify(emptyVerification())]);
  }
  if (kind === "organiser") {
    // organisers start as residents with a draft application; a moderator decides
    const about = typeof b.about === "string" ? b.about.trim().slice(0, 600) : "";
    const data = { ...emptyOrganiserApplication(), publicName: name, contactEmail: email, emirate, area, intro: about };
    await q(`insert into hayya_organiser_apps (id, account_id, status, data) values ($1, $2, 'draft', $3::jsonb)`, [newRecordId("oa"), id, JSON.stringify(data)]);
  }
  const res = NextResponse.json({ account: { id, email, kind, name, emirate, area, isAdmin: isAdminEmail(email), organiserStatus: kind === "organiser" ? "draft" : null, isOrganiser: false, joined: new Date().toISOString().slice(0, 10) } }, { status: 201, headers: noStore });
  setSession(res, id);
  return res;
});
