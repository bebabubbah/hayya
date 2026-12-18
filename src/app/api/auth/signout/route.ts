import { NextResponse } from "next/server";
import { clearSession, noStore } from "@/lib/server/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  clearSession(res);
  return res;
}
