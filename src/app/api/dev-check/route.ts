import { NextResponse } from "next/server";
import { getVoterSessionState } from "@/lib/session";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Step = { ok: boolean; ms: number; detail?: unknown };

async function timed(run: () => Promise<{ ok: boolean; detail?: unknown }>) {
  const start = Date.now();
  try {
    const result = await run();
    return { ...result, ms: Date.now() - start } satisfies Step;
  } catch (error) {
    const cause = (error as { cause?: { code?: string; message?: string } })
      ?.cause;
    return {
      ok: false,
      ms: Date.now() - start,
      detail: {
        message: error instanceof Error ? error.message : String(error),
        cause: cause?.code ?? cause?.message ?? null,
      },
    } satisfies Step;
  }
}

// Diagnostik lokal untuk login. Hanya aktif saat npm run dev (production = 404).
// Buka: http://localhost:3000/api/dev-check
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }

  const nim = "999999999901";
  let host: string | null = null;
  try {
    host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    host = null;
  }

  const env = {
    supabaseHost: host,
    publishableKeySet: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    secretKeySet: Boolean(
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    voterSessionSecretSet: Boolean(
      process.env.VOTER_SESSION_SECRET || process.env.ADMIN_PASSWORD,
    ),
    nodeEnv: process.env.NODE_ENV,
  };

  const steps: Record<string, Step> = {};

  steps.settingsTable = await timed(async () => {
    const { error } = await getSupabaseAdmin()
      .from("settings")
      .select("key")
      .limit(1);
    return { ok: !error, detail: error ?? undefined };
  });

  steps.testVoterRow = await timed(async () => {
    const { data, error } = await getSupabaseAdmin()
      .from("voters")
      .select("nim, name, is_active, session_version, intro_seen_at")
      .eq("nim", nim)
      .maybeSingle();
    return { ok: !error && Boolean(data), detail: error ?? data ?? "baris tidak ditemukan" };
  });

  steps.verifyPassword = await timed(async () => {
    const { data, error } = await getSupabaseAdmin().rpc(
      "verify_voter_password",
      { p_nim: nim, p_password: "test1234" },
    );
    return { ok: !error && data === true, detail: error ?? data };
  });

  // none = browser tidak mengirim cookie login; ok = cookie tersimpan dan valid;
  // kicked = login ini sudah digantikan login lain; invalid/inactive = cookie/akun bermasalah.
  const sessionState = await getVoterSessionState();
  const browserSession = {
    reason: sessionState.reason,
    nim: sessionState.session?.nim ?? null,
  };

  const allOk = Object.values(steps).every((step) => step.ok);
  return NextResponse.json(
    { allOk, env, browserSession, steps },
    { headers: { "Cache-Control": "no-store" } },
  );
}
