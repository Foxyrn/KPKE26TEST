import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { cache } from "react";
import { getSupabaseAdmin } from "@/lib/supabase";

export type VoterSession = {
  nim: string;
  name: string;
  v: number;
};

const COOKIE_NAME = "voter_session";

function getSecret(): string | null {
  return process.env.VOTER_SESSION_SECRET ?? process.env.ADMIN_PASSWORD ?? null;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) return false;
  return timingSafeEqual(aBuffer, bBuffer);
}

async function readVoterSession(): Promise<VoterSession | null> {
  const secret = getSecret();
  if (!secret) return null;

  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!raw) return null;

  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload, secret);
  if (!safeEqual(signature, expected)) return null;

  let parsed: { nim?: unknown; name?: unknown; v?: unknown };
  try {
    parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { nim?: unknown; name?: unknown; v?: unknown };
  } catch {
    return null;
  }

  if (
    typeof parsed.nim !== "string" ||
    typeof parsed.name !== "string" ||
    typeof parsed.v !== "number"
  ) {
    return null;
  }

  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voters")
      .select("nim, name, is_active, session_version")
      .eq("nim", parsed.nim)
      .maybeSingle();

    if (!data || data.is_active === false) return null;
    if (Number(data.session_version) !== parsed.v) return null;

    return { nim: data.nim, name: data.name, v: parsed.v };
  } catch {
    return null;
  }
}

export const getVoterSession = cache(readVoterSession);

export async function setVoterSession(session: VoterSession): Promise<void> {
  const secret = getSecret();
  if (!secret) {
    throw new Error(
      "Voter session secret belum dikonfigurasi (VOTER_SESSION_SECRET/ADMIN_PASSWORD).",
    );
  }

  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = sign(payload, secret);
  const isProduction = process.env.NODE_ENV === "production";

  (await cookies()).set(COOKIE_NAME, `${payload}.${signature}`, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 60 * 60,
    path: "/",
  });
}

export async function clearVoterSession(): Promise<void> {
  (await cookies()).set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}
