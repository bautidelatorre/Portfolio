import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { gmailAuthUrl } from "@/lib/crm/gmail";

export async function GET(request: Request) {
  const session = await auth();
  const origin = new URL(request.url).origin;
  if (!session) return NextResponse.redirect(new URL("/admin/login", origin));

  const state = randomBytes(16).toString("hex");
  (await cookies()).set("gmail_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/api/gmail",
  });
  return NextResponse.redirect(gmailAuthUrl(origin, state));
}
