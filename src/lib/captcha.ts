import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { verifyTurnstile } from "@/lib/turnstile";
import { getCloudflareEnabled } from "@/lib/settings";

const COOKIE_NAME = "captcha_ok";
const MAX_AGE = 60 * 15;

function getSecret(): string | undefined {
  return process.env.TURNSTILE_SECRET_KEY;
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

export async function setCaptchaVerified(): Promise<void> {
  const secret = getSecret();
  if (!secret) return;

  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + MAX_AGE * 1000 }),
  ).toString("base64url");
  const signature = sign(payload, secret);

  (await cookies()).set(COOKIE_NAME, `${payload}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE,
    path: "/",
  });
}

export async function isCaptchaVerified(): Promise<boolean> {
  const secret = getSecret();
  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!secret || !raw) return false;

  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return false;

  const expected = sign(payload, secret);
  if (!safeEqual(signature, expected)) return false;

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { exp?: unknown };

    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export type CaptchaCheck = { ok: true } | { ok: false; expired?: boolean };

export async function requireCaptcha(token: string): Promise<CaptchaCheck> {
  if (!(await getCloudflareEnabled())) return { ok: true };
  if (await isCaptchaVerified()) return { ok: true };
  if (!token) return { ok: false, expired: true };

  const isHuman = await verifyTurnstile(token);
  if (!isHuman) return { ok: false };

  await setCaptchaVerified();
  return { ok: true };
}
