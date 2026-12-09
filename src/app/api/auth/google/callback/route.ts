import { NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { getSupabaseAdmin } from "@/lib/supabase";
import { setVoterSession } from "@/lib/session";

const MAX_ACCOUNTS_PER_DEVICE = 10;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/login?error=Akses%20ditolak%20Google", req.url),
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  if (!clientId || !clientSecret || !baseUrl) {
    return NextResponse.redirect(
      new URL("/login?error=Login%20Google%20belum%20dikonfigurasi", req.url),
    );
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
      return NextResponse.redirect(
        new URL("/login?error=Wajib%20menggunakan%20email%20UNEJ", req.url),
      );
    }

    const nim = email.split("@")[0];
    const [deviceId] = state.split("|");

    if (!deviceId) {
      return NextResponse.redirect(
        new URL("/rejected?reason=device", req.url),
      );
    }

    let admin;
    try {
      admin = getSupabaseAdmin();
    } catch {
      return NextResponse.redirect(
        new URL("/login?error=Server%20belum%20dikonfigurasi", req.url),
      );
    }

    const { data: voter } = await admin
      .from("voters")
      .select("nim, name, device_id")
      .eq("nim", nim)
      .maybeSingle();

    if (!voter) {
      return NextResponse.redirect(
        new URL("/rejected?reason=unregistered", req.url),
      );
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
      return NextResponse.redirect(
        new URL("/login?error=Perangkat%20mencapai%20batas%20login", req.url),
      );
    }

    if (voter.device_id && voter.device_id !== deviceId) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Akun%20terkunci%20di%20perangkat%20lain",
          req.url,
        ),
      );
    }

    if (voter.device_id !== deviceId) {
      await admin.from("voters").update({ device_id: deviceId }).eq("nim", nim);
    }

    await setVoterSession({ nim: voter.nim, name: voter.name });

    return NextResponse.redirect(new URL("/", req.url));
  } catch (error) {
    console.error("Google callback error:", error);
    return NextResponse.redirect(
      new URL("/login?error=Gagal%20login%20Google", req.url),
    );
  }
}
