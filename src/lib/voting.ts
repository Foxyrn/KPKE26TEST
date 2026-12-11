import { getSupabaseAdmin } from "@/lib/supabase";

export type VotingState = {
  status: "open" | "closed";
  start: string;
  end: string;
};

export async function getVotingState(): Promise<VotingState> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voting_stages")
      .select("status, scheduled_start, scheduled_end, started_at")
      .eq("status", "active")
      .maybeSingle();

    if (!data) {
      return { status: "closed", start: "", end: "" };
    }

    return {
      status: "open",
      start: data.scheduled_start ?? data.started_at ?? "",
      end: data.scheduled_end ?? "",
    };
  } catch {
    return { status: "closed", start: "", end: "" };
  }
}

export type VoterState = {
  name: string;
  hasVoted: boolean;
};

export async function getVoterState(
  nim: string,
): Promise<VoterState | null> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voters")
      .select("name")
      .eq("nim", nim)
      .maybeSingle();

    if (!data) return null;

    const { data: stage } = await admin
      .from("voting_stages")
      .select("id")
      .eq("status", "active")
      .maybeSingle();

    let hasVoted = false;
    if (stage) {
      const { data: vote } = await admin
        .from("stage_votes")
        .select("nim")
        .eq("stage_id", stage.id)
        .eq("nim", nim)
        .maybeSingle();
      hasVoted = Boolean(vote);
    }

    return { name: data.name, hasVoted };
  } catch {
    return null;
  }
}
