import { getSupabaseAdmin } from "@/lib/supabase";
import { formatVoterName } from "@/lib/format";
import { getStudentNameMap } from "@/lib/student-data";
import { getVotingState, type VotingState } from "@/lib/voting";

type VoterLite = { nim: string; has_voted: boolean };

type VoterDbRow = {
  nim: string;
  name: string;
  password_hash: string;
  password_plain: string | null;
  has_voted: boolean;
  is_active: boolean;
  device_id: string | null;
  telegram_chat_id: number | string | null;
  created_at: string | null;
};

type CandidateDbRow = {
  id: number;
  number: number;
  name: string;
  nim: string | null;
  vote_count: number | null;
  image_src?: string | null;
  vision?: string | null;
  mission?: string | null;
};

export type AdminCandidate = {
  id: number;
  number: number;
  name: string;
  nim: string | null;
  imageSrc: string | null;
  voteCount: number;
};

export type AdminCandidateDetail = AdminCandidate & {
  vision: string | null;
  mission: string | null;
};

export type AdminVoter = {
  nim: string;
  name: string;
  passwordHash: string;
  passwordPlain: string | null;
  hasVoted: boolean;
  isActive: boolean;
  deviceId: string | null;
  telegramChatId: number | string | null;
  fullName: string;
  createdAt: string | null;
};

export type VoterToken = {
  token: string;
  createdAt: string | null;
  isUsed: boolean;
  expiresAt: string | null;
  isExpired: boolean;
};

export type AdminOverview = {
  totalVoters: number;
  totalVoted: number;
  totalNotVoted: number;
  participation: string;
  totalVotes: number;
  candidates: AdminCandidate[];
  voting: VotingState;
};

export type CohortStat = {
  year: string;
  total: number;
  voted: number;
  notVoted: number;
  percent: string;
};

export type ResultsData = AdminOverview & {
  cohorts: CohortStat[];
};

function buildOverview(
  voters: VoterLite[],
  candidates: AdminCandidate[],
  voting: VotingState,
): AdminOverview {
  const totalVoters = voters.length;
  const totalVoted = voters.filter((voter) => voter.has_voted).length;
  const totalNotVoted = totalVoters - totalVoted;
  const participation =
    totalVoters > 0
      ? `${((totalVoted / totalVoters) * 100).toFixed(1)}%`
      : "0%";
  const totalVotes = candidates.reduce(
    (sum, candidate) => sum + candidate.voteCount,
    0,
  );

  return {
    totalVoters,
    totalVoted,
    totalNotVoted,
    participation,
    totalVotes,
    candidates,
    voting,
  };
}

function mapCandidate(row: CandidateDbRow): AdminCandidate {
  return {
    id: row.id,
    number: row.number,
    name: row.name,
    nim: row.nim,
    imageSrc: row.image_src ?? null,
    voteCount: row.vote_count ?? 0,
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const voting = await getVotingState();

  try {
    const admin = getSupabaseAdmin();
    const [totalResult, votedResult, candidatesResult] = await Promise.all([
      admin.from("voters").select("*", { count: "exact", head: true }),
      admin
        .from("voters")
        .select("*", { count: "exact", head: true })
        .eq("has_voted", true),
      admin
        .from("candidates")
        .select("id, number, name, nim, vote_count")
        .order("number", { ascending: true }),
    ]);

    const totalVoters = totalResult.count ?? 0;
    const totalVoted = votedResult.count ?? 0;
    const totalNotVoted = totalVoters - totalVoted;
    const participation =
      totalVoters > 0
        ? `${((totalVoted / totalVoters) * 100).toFixed(1)}%`
        : "0%";
    const candidates = ((candidatesResult.data ?? []) as CandidateDbRow[]).map(
      mapCandidate,
    );
    const totalVotes = candidates.reduce(
      (sum, candidate) => sum + candidate.voteCount,
      0,
    );

    return {
      totalVoters,
      totalVoted,
      totalNotVoted,
      participation,
      totalVotes,
      candidates,
      voting,
    };
  } catch {
    return buildOverview([], [], voting);
  }
}

export async function getVotersList(): Promise<AdminVoter[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voters")
      .select(
        "nim, name, password_hash, password_plain, has_voted, is_active, device_id, telegram_chat_id, created_at",
      )
      .order("nim", { ascending: true });

    const voters = (data ?? []) as VoterDbRow[];
    const studentNames = await getStudentNameMap(
      voters.map((voter) => voter.nim),
    );

    return voters.map((voter) => ({
      nim: voter.nim,
      name: formatVoterName(voter.name),
      passwordHash: voter.password_hash,
      passwordPlain: voter.password_plain,
      hasVoted: Boolean(voter.has_voted),
      isActive: voter.is_active !== false,
      deviceId: voter.device_id,
      telegramChatId: voter.telegram_chat_id,
      fullName: studentNames.get(voter.nim) ?? voter.name,
      createdAt: voter.created_at,
    }));
  } catch {
    return [];
  }
}

export async function getVoterTokens(): Promise<Map<string, VoterToken>> {
  const tokens = new Map<string, VoterToken>();

  try {
    const admin = getSupabaseAdmin();
    const { data: stage } = await admin
      .from("voting_stages")
      .select("id")
      .eq("status", "active")
      .maybeSingle();

    if (!stage) return tokens;

    const { data } = await admin
      .from("voting_tokens")
      .select("token, generated_for, is_used, expires_at, created_at")
      .eq("stage_id", stage.id)
      .not("generated_for", "is", null)
      .order("created_at", { ascending: false });

    for (const row of (data ?? []) as {
      token: string;
      generated_for: string | null;
      is_used: boolean;
      expires_at: string | null;
      created_at: string | null;
    }[]) {
      if (!row.generated_for) continue;

      const expiresAt = row.expires_at ?? null;
      const isExpired =
        expiresAt !== null && new Date(expiresAt).getTime() <= Date.now();
      const existing = tokens.get(row.generated_for);

      if (!existing || (existing.isUsed && !row.is_used)) {
        tokens.set(row.generated_for, {
          token: row.token,
          createdAt: row.created_at ?? null,
          isUsed: Boolean(row.is_used),
          expiresAt,
          isExpired,
        });
      }
    }
  } catch {
    return tokens;
  }

  return tokens;
}

export async function getCandidatesList(): Promise<AdminCandidateDetail[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("candidates")
      .select("id, number, name, nim, vision, mission, image_src, vote_count")
      .order("number", { ascending: true });

    return ((data ?? []) as CandidateDbRow[]).map((row) => ({
      ...mapCandidate(row),
      vision: row.vision ?? null,
      mission: row.mission ?? null,
    }));
  } catch {
    return [];
  }
}

export async function getResultsData(): Promise<ResultsData> {
  const voting = await getVotingState();

  try {
    const admin = getSupabaseAdmin();
    const [votersResult, candidatesResult] = await Promise.all([
      admin.from("voters").select("nim, has_voted"),
      admin
        .from("candidates")
        .select("id, number, name, nim, vote_count")
        .order("number", { ascending: true }),
    ]);

    const voters = (votersResult.data ?? []) as VoterLite[];
    const candidates = ((candidatesResult.data ?? []) as CandidateDbRow[]).map(
      mapCandidate,
    );
    const overview = buildOverview(voters, candidates, voting);

    const cohortMap: Record<string, CohortStat> = {};
    for (const voter of voters) {
      const year = voter.nim ? voter.nim.substring(0, 2) : "??";
      if (!cohortMap[year]) {
        cohortMap[year] = { year, total: 0, voted: 0, notVoted: 0, percent: "0%" };
      }
      cohortMap[year].total += 1;
      if (voter.has_voted) {
        cohortMap[year].voted += 1;
      } else {
        cohortMap[year].notVoted += 1;
      }
    }

    const cohorts = Object.values(cohortMap)
      .map((cohort) => ({
        ...cohort,
        percent:
          cohort.total > 0
            ? `${((cohort.voted / cohort.total) * 100).toFixed(1)}%`
            : "0%",
      }))
      .sort((a, b) => a.year.localeCompare(b.year));

    return { ...overview, cohorts };
  } catch {
    return { ...buildOverview([], [], voting), cohorts: [] };
  }
}
