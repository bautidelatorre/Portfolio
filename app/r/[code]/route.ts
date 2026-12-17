import { NextResponse } from "next/server";
import { resolveClick } from "@/lib/crm/tracking";
import { SITE_URL } from "@/lib/niches";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let target: string | null = null;
  try {
    target = await resolveClick(code, request.headers.get("user-agent") ?? "");
  } catch {
    // Never leave the visitor stranded because of the tracking.
  }
  return NextResponse.redirect(target ?? SITE_URL, 302);
}
