import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getVoterSession } from "@/lib/session";

export async function GET() {
  const raw = (await cookies()).get("voter_session")?.value;
  const headerStore = await headers();

  let cookieData: { nim?: string; v?: number } | null = null;
  if (raw) {
    const [payload] = raw.split(".");
    try {
      cookieData = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8"),
      ) as { nim?: string; v?: number };
    } catch {
      cookieData = null;
    }
  }

  let dbVersion: number | null = null;
  if (cookieData?.nim) {
    try {
      const admin = getSupabaseAdmin();
      const { data } = await admin
        .from("voters")
        .select("session_version")
        .eq("nim", cookieData.nim)
        .maybeSingle();
      dbVersion = data?.session_version ?? null;
    } catch {
      dbVersion = null;
    }
  }

  const session = await getVoterSession();

  return NextResponse.json(
    {
      hasCookie: Boolean(raw),
      cookieVersion: cookieData?.v ?? null,
      cookieNim: cookieData?.nim ?? null,
      dbVersion,
      valid: Boolean(session),
      host: headerStore.get("host"),
      forwardedProto: headerStore.get("x-forwarded-proto"),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
