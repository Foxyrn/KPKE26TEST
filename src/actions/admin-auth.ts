"use server";

import { timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { clearAdminSession, createAdminSession } from "@/lib/admin-session";
import { requireCaptcha } from "@/lib/captcha";

function safeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) return false;
  return timingSafeEqual(aBuffer, bBuffer);
}

export async function adminLogin(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const token = String(formData.get("cf-turnstile-response") ?? "");

  if (!username || !password) {
    return { error: "Username dan password wajib diisi." };
  }

  const captcha = await requireCaptcha(token);
  if (!captcha.ok) {
    return {
      error: captcha.expired
        ? "Sesi captcha kedaluwarsa. Muat ulang halaman."
        : "Verifikasi captcha gagal. Silakan coba lagi.",
      captchaExpired: captcha.expired ?? false,
    };
  }

  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;

  if (!expectedUsername || !expectedPassword) {
    return { error: "Admin belum dikonfigurasi. Hubungi developer." };
  }

  if (
    !safeEqual(username, expectedUsername) ||
    !safeEqual(password, expectedPassword)
  ) {
    return { error: "Username atau password salah." };
  }

  await createAdminSession(expectedPassword);
  redirect("/admin/dashboard");
}

export async function adminLogout() {
  await clearAdminSession();
  redirect("/admin/login");
}
