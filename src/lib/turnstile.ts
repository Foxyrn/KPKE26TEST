import { headers } from "next/headers";

type TurnstileResponse = {
  success?: boolean;
  "error-codes"?: string[];
};

export async function verifyTurnstile(
  token: string | null | undefined,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;

  try {
    const remoteip = (await headers()).get("cf-connecting-ip") ?? undefined;
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, response: token, remoteip }),
        cache: "no-store",
      },
    );

    const data = (await response.json()) as TurnstileResponse;

    if (data.success !== true) {
      console.error(
        "[turnstile] verification failed:",
        data["error-codes"]?.join(", ") ?? "unknown",
      );
    }

    return data.success === true;
  } catch (error) {
    console.error("[turnstile] verification error:", error);
    return false;
  }
}
