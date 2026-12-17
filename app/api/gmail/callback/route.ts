import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectGmail } from "@/lib/crm/gmail";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const back = (msg: string) =>
    NextResponse.redirect(new URL(`/admin/studios?tab=ajustes&gmail=${encodeURIComponent(msg)}`, origin));

  const session = await auth();
  if (!session) return NextResponse.redirect(new URL("/admin/login", origin));

  const jar = await cookies();
  const expected = jar.get("gmail_oauth_state")?.value;
  jar.delete({ name: "gmail_oauth_state", path: "/api/gmail" });

  const error = url.searchParams.get("error");
  if (error) return back(`error:${error}`);
  const code = url.searchParams.get("code");
  if (!code || !expected || url.searchParams.get("state") !== expected) {
    return back("error:La conexión expiró, probá de nuevo.");
  }

  try {
    await connectGmail(code, origin);
    return back("ok");
  } catch (err) {
    return back(`error:${(err as Error).message}`);
  }
}
