"use server";

import { redirect } from "next/navigation";
import { OAuth2Client } from "google-auth-library";
import { requireCaptcha } from "@/lib/captcha";
import { getPageStatus } from "@/lib/settings";

export async function googleLogin(formData: FormData) {
  const pageStatus = await getPageStatus("login");
  if (pageStatus !== "active") {
    redirect("/login");
  }

  const deviceId = String(formData.get("device_id") ?? "").trim();
  const token = String(formData.get("cf-turnstile-response") ?? "");

  if (!deviceId) {
    return { error: "Perangkat belum siap. Muat ulang halaman." };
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

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  if (!clientId || !clientSecret || !baseUrl) {
    return { error: "Login Google belum dikonfigurasi. Hubungi panitia." };
  }

  const client = new OAuth2Client(
    clientId,
    clientSecret,
    `${baseUrl}/api/auth/google/callback`,
  );

  const state = `${deviceId}|${crypto.randomUUID()}`;

  const authorizeUrl = client.generateAuthUrl({
    access_type: "offline",
    scope: [
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
    ],
    prompt: "select_account",
    hd: "mail.unej.ac.id",
    state,
  });

  redirect(authorizeUrl);
}
