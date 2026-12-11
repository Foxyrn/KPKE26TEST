import { NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createVoterSessionCookie } from "@/lib/session";

const MAX_ACCOUNTS_PER_DEVICE = 10;

type StartSessionResult = {
  success?: boolean;
  message?: string;
  name?: string;
  session_version?: number;
  kicked?: boolean;
};

function resolveBaseUrl(req: Request): string {
  const envBase = process.env.NEXT_PUBLIC_BASE_URL;
  if (envBase) return envBase;

  const url = new URL(req.url);
  const proto =
    req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host =
    req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;

  return `${proto}://${host}`;
}

function redirectTo(req: Request, path: string) {
  return NextResponse.redirect(new URL(path, resolveBaseUrl(req)));
}

function loginError(req: Request, message: string) {
  return redirectTo(req, `/login?error=${encodeURIComponent(message)}`);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return loginError(req, "Akses ditolak Google.");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  if (!clientId || !clientSecret || !baseUrl) {
    return loginError(req, "Login Google belum dikonfigurasi.");
  }

  try {
    const client = new OAuth2Client(
      clientId,
      clientSecret,
      `${baseUrl}/api/auth/google/callback`,
    );

    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token as string,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    const email = payload?.email;

    if (!email || !email.endsWith("@mail.unej.ac.id")) {
      return loginError(req, "Wajib menggunakan email @mail.unej.ac.id.");
    }

    const nim = email.split("@")[0];
    const [deviceId] = state.split("|");

    if (!deviceId) {
      return loginError(req, "Sesi perangkat tidak valid. Silakan login ulang.");
    }

    let admin;
    try {
      admin = getSupabaseAdmin();
    } catch {
      return loginError(req, "Server belum dikonfigurasi. Hubungi panitia.");
    }

    const { data: voter } = await admin
      .from("voters")
      .select("nim, name, device_id, is_active")
      .eq("nim", nim)
      .maybeSingle();

    if (!voter) {
      return loginError(
        req,
        "Akun Anda tidak terdaftar sebagai pemilih KPK 2026.",
      );
    }

    if (voter.is_active === false) {
      return loginError(req, "Akun Anda dinonaktifkan. Hubungi panitia.");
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
      return loginError(
        req,
        "Perangkat ini telah mencapai batas login. Hubungi panitia.",
      );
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
      return loginError(req, "Gagal memulai sesi. Silakan coba lagi.");
    }

    const destination = started.kicked ? "/?notice=kicked" : "/";
    const response = redirectTo(req, destination);
    const cookie = await createVoterSessionCookie({
      nim: voter.nim,
      name: started.name,
      v: started.session_version,
    });
    response.cookies.set(cookie.name, cookie.value, cookie.options);

    return response;
  } catch (error) {
    console.error("Google callback error:", error);
    return loginError(req, "Gagal login Google. Silakan coba lagi.");
  }
}
