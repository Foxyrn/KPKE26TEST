"use server";

import { setCaptchaVerified } from "@/lib/captcha";
import { assertPageActive } from "@/lib/page-guard";
import { verifyTurnstile } from "@/lib/turnstile";

export async function confirmCaptcha(token: string) {
  await assertPageActive("login");

  const isHuman = await verifyTurnstile(token);
  if (!isHuman) {
    return { success: false, message: "Verifikasi captcha gagal. Silakan coba lagi." };
  }

  await setCaptchaVerified();
  return { success: true };
}
