"use server";

import { getSupabaseAdmin } from "@/lib/supabase";
import { getVoterSession } from "@/lib/session";

export async function markIntroSeen(): Promise<{ ok: boolean }> {
  const session = await getVoterSession();
  if (!session) return { ok: false };

  try {
    const { error } = await getSupabaseAdmin()
      .from("voters")
      .update({ intro_seen_at: new Date().toISOString() })
      .eq("nim", session.nim)
      .is("intro_seen_at", null);

    return { ok: !error };
  } catch {
    return { ok: false };
  }
}
