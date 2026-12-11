import { cookies, headers } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

export type VoterSession = {
  nim: string;
  name: string;
  v: number;
};

type VoterSessionCookie = {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
  };
};

const COOKIE_NAME = "voter_session";
const MAX_AGE = 60 * 60;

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

async function isSecureRequest(): Promise<boolean> {
  const proto = (await headers())
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (proto) return proto === "https";
  return process.env.NODE_ENV === "production";
}

export async function createVoterSessionCookie(
  session: VoterSession,
): Promise<VoterSessionCookie> {
  const secret = getSecret();
  if (!secret) {
    throw new Error(
      "Voter session secret belum dikonfigurasi (VOTER_SESSION_SECRET/ADMIN_PASSWORD).",
    );
  }

  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = sign(payload, secret);

  return {
    name: COOKIE_NAME,
    value: `${payload}.${signature}`,
    options: {
      httpOnly: true,
      secure: await isSecureRequest(),
      sameSite: "lax",
      maxAge: MAX_AGE,
      path: "/",
    },
  };
}

export type VoterSessionReason =
  | "none"
  | "invalid"
  | "inactive"
  | "kicked"
  | "ok";

export type VoterSessionState = {
  session: VoterSession | null;
  reason: VoterSessionReason;
};

async function readVoterSessionState(): Promise<VoterSessionState> {
  const secret = getSecret();
  if (!secret) return { session: null, reason: "invalid" };

  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!raw) return { session: null, reason: "none" };

  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return { session: null, reason: "invalid" };

  const expected = sign(payload, secret);
  if (!safeEqual(signature, expected)) {
    return { session: null, reason: "invalid" };
  }

  let parsed: { nim?: unknown; name?: unknown; v?: unknown };
  try {
    parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { nim?: unknown; name?: unknown; v?: unknown };
  } catch {
    return { session: null, reason: "invalid" };
  }

  if (
    typeof parsed.nim !== "string" ||
    typeof parsed.name !== "string" ||
    typeof parsed.v !== "number"
  ) {
    return { session: null, reason: "invalid" };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voters")
      .select("nim, name, is_active, session_version")
      .eq("nim", parsed.nim)
      .maybeSingle();

    if (!data || data.is_active === false) {
      return { session: null, reason: "inactive" };
    }
    if (Number(data.session_version) !== parsed.v) {
      return { session: null, reason: "kicked" };
    }

    return {
      session: { nim: data.nim, name: data.name, v: parsed.v },
      reason: "ok",
    };
  } catch {
    return { session: null, reason: "invalid" };
  }
}

export async function getVoterSessionState(): Promise<VoterSessionState> {
  return readVoterSessionState();
}

export async function getVoterSession(): Promise<VoterSession | null> {
  return (await readVoterSessionState()).session;
}

export async function setVoterSession(session: VoterSession): Promise<void> {
  const cookie = await createVoterSessionCookie(session);
  (await cookies()).set(cookie.name, cookie.value, cookie.options);
}

export async function clearVoterSession(): Promise<void> {
  (await cookies()).set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: await isSecureRequest(),
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}
