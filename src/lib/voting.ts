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
      .from("settings")
      .select("key, value")
      .in("key", ["voting_start", "voting_end", "voting_status"]);

    const start = data?.find((row) => row.key === "voting_start")?.value ?? "";
    const end = data?.find((row) => row.key === "voting_end")?.value ?? "";
    const currentStatus = data?.find(
      (row) => row.key === "voting_status",
    )?.value;

    if (!start || !end) {
      return {
        status: currentStatus === "open" ? "open" : "closed",
        start,
        end,
      };
    }

    const now = new Date();
    const isOpen = now >= new Date(start) && now <= new Date(end);

    return { status: isOpen ? "open" : "closed", start, end };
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
      .select("name, has_voted")
      .eq("nim", nim)
      .maybeSingle();

    if (!data) return null;

    return { name: data.name, hasVoted: Boolean(data.has_voted) };
  } catch {
    return null;
  }
}
