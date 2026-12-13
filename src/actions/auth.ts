"use server";

import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { clearVoterSession, setVoterSession } from "@/lib/session";
import { requireCaptcha } from "@/lib/captcha";
import { assertPageActive } from "@/lib/page-guard";
import { shouldShowIntro } from "@/lib/intro";

const MAX_ACCOUNTS_PER_DEVICE = 10;

type StartSessionResult = {
  success?: boolean;
  message?: string;
  name?: string;
  session_version?: number;
  kicked?: boolean;
};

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
    .select("nim, name, device_id, is_active")
    .eq("nim", nim)
    .maybeSingle();

  if (!voter) {
    return {
      error: "Akun Anda tidak terdaftar sebagai pemilih KPK 2026.",
      clearForm: true,
    };
  }

  const { data: passwordOk, error: verifyError } = await admin.rpc(
    "verify_voter_password",
    { p_nim: nim, p_password: password },
  );

  if (verifyError || !passwordOk) {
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

  const { data: sessionData, error: sessionError } = await admin.rpc(
    "start_voter_session",
    { p_nim: nim, p_device_id: deviceId },
  );
  const started = sessionData as StartSessionResult | null;

  if (
    sessionError ||
    !started?.success ||
    typeof started.name !== "string" ||
    typeof started.session_version !== "number"
  ) {
    return {
      error: "Gagal memulai sesi. Silakan coba lagi.",
    };
  }

  await setVoterSession({
    nim: voter.nim,
    name: started.name,
    v: started.session_version,
  });
  return {
    redirectTo: started.kicked ? "/?notice=kicked" : "/",
    showIntro: await shouldShowIntro(voter.nim),
  };
}

export async function logout() {
  await clearVoterSession();
  redirect("/login");
}
