import { cookies } from "next/headers";

export type VoterSession = {
  nim: string;
  name: string;
};

const COOKIE_NAME = "voter_session";

export async function getVoterSession(): Promise<VoterSession | null> {
  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<VoterSession>;
    if (typeof parsed.nim === "string" && typeof parsed.name === "string") {
      return { nim: parsed.nim, name: parsed.name };
    }
  } catch {
    return null;
  }

  return null;
}

export async function setVoterSession(session: VoterSession): Promise<void> {
  const isProduction = process.env.NODE_ENV === "production";

  (await cookies()).set(COOKIE_NAME, JSON.stringify(session), {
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
