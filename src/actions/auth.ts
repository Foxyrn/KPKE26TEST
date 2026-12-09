"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { clearVoterSession, setVoterSession } from "@/lib/session";
import { requireCaptcha } from "@/lib/captcha";
import { assertPageActive } from "@/lib/page-guard";

const MAX_ACCOUNTS_PER_DEVICE = 10;

export async function clientLogin(formData: FormData) {
  await assertPageActive("login");

  const nim = String(formData.get("nim") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const token = String(formData.get("cf-turnstile-response") ?? "");
  const deviceId = String(formData.get("device_id") ?? "").trim();

  if (!nim || !password) {
    return { error: "NIM dan password wajib diisi." };
  }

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

  let admin;
  try {
    admin = getSupabaseAdmin();
  } catch {
    return { error: "Server belum dikonfigurasi. Hubungi panitia." };
  }

  const { data: voter } = await admin
    .from("voters")
    .select("nim, name, password_hash, device_id, is_active")
    .eq("nim", nim)
    .maybeSingle();

  if (!voter || !(await bcrypt.compare(password, voter.password_hash))) {
    return {
      error: "Akun Anda tidak terdaftar sebagai pemilih KPK 2026.",
      clearForm: true,
    };
  }

  if (voter.is_active === false) {
    return {
      error: "Akun Anda dinonaktifkan. Hubungi panitia.",
      clearForm: true,
    };
  }

  const { data: usersOnDevice } = await admin
    .from("voters")
    .select("nim")
    .eq("device_id", deviceId);

  const deviceUsers = usersOnDevice ?? [];
  const isRegistered = deviceUsers.some((user) => user.nim === nim);
  const otherUsersCount = isRegistered
    ? deviceUsers.length - 1
    : deviceUsers.length;

  if (!isRegistered && otherUsersCount >= MAX_ACCOUNTS_PER_DEVICE) {
    return {
      error: "Perangkat ini telah mencapai batas login. Mohon hubungi panitia.",
    };
  }

  if (voter.device_id !== deviceId) {
    await admin.from("voters").update({ device_id: deviceId }).eq("nim", nim);
  }

  await setVoterSession({ nim: voter.nim, name: voter.name });
  redirect("/");
}

export async function logout() {
  await clearVoterSession();
  redirect("/login");
}
