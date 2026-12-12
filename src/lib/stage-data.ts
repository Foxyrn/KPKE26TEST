import { getSupabaseAdmin } from "@/lib/supabase";
import { getStudentNameMap } from "@/lib/student-data";

export type StageStatus = "draft" | "active" | "paused" | "ended";
export type VoterMode = "all" | "selected";

export type StageSummary = {
  id: string;
  name: string;
  status: StageStatus;
  voterMode: VoterMode;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  candidateCount: number;
  selectedVoterCount: number;
};

export type StageConfig = {
  candidateIds: number[];
  voterNims: string[];
};

export type CandidateOption = {
  id: number;
  number: number;
  name: string;
};

export type VoterOption = {
  nim: string;
  name: string;
  isActive: boolean;
};

export type StageResultCandidate = CandidateOption & {
  voteCount: number;
  percent: number;
};

export type ActiveStageResults = {
  stage: StageSummary;
  candidates: StageResultCandidate[];
  totalVotes: number;
  eligibleVoters: number;
  votedVoters: number;
} | null;

export type StageCandidateCohortResult = {
  id: number;
  number: number;
  name: string;
  total: number;
  cohorts: Record<string, number>;
};

export type StageCohortResult = {
  year: string;
  total: number;
  voted: number;
  notVoted: number;
  percent: number;
};

export type StageParticipant = {
  nim: string;
  name: string;
  cohort: string;
  hasVoted: boolean;
  candidateId: number | null;
  votedAt: string | null;
};

export type DetailedStageResults = {
  stage: StageSummary;
  candidates: StageCandidateCohortResult[];
  cohorts: StageCohortResult[];
  participants: StageParticipant[];
  totalVotes: number;
  eligibleVoters: number;
  votedVoters: number;
} | null;

export type AuditLog = {
  id: number;
  actor: string;
  action: string;
  target: string | null;
  name: string;
  createdAt: string;
};

type StageRow = {
  id: string;
  name: string;
  status: string;
  voter_mode: string;
  scheduled_start: string | null;
  scheduled_end: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  candidate_count: number | null;
  selected_voter_count: number | null;
};

function formatResultParticipantName(value: string): string {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 4) return words.join(" ");
  const [first, second, ...rest] = words;
  const initials = rest
    .map((word) => `${word.charAt(0).toUpperCase()}.`)
    .join(" ");
  return `${first} ${second} ${initials}`;
}

function mapStage(row: StageRow): StageSummary {
  return {
    id: row.id,
    name: row.name,
    status: row.status as StageStatus,
    voterMode: row.voter_mode === "selected" ? "selected" : "all",
    scheduledStart: row.scheduled_start,
    scheduledEnd: row.scheduled_end,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    createdAt: row.created_at,
    candidateCount: row.candidate_count ?? 0,
    selectedVoterCount: row.selected_voter_count ?? 0,
  };
}

export async function getStageSummaries(): Promise<StageSummary[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voting_stage_summaries")
      .select("*")
      .order("created_at", { ascending: false });

    return ((data ?? []) as StageRow[]).map(mapStage);
  } catch {
    return [];
  }
}

export async function getCandidateOptions(): Promise<CandidateOption[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("candidates")
      .select("id, number, name")
      .order("number", { ascending: true });

    return ((data ?? []) as CandidateOption[]).map((row) => ({
      id: row.id,
      number: row.number,
      name: row.name,
    }));
  } catch {
    return [];
  }
}

export async function getVoterOptions(): Promise<VoterOption[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("voters")
      .select("nim, name, is_active")
      .order("name", { ascending: true });

    return ((data ?? []) as {
      nim: string;
      name: string;
      is_active: boolean | null;
    }[]).map((row) => ({
      nim: row.nim,
      name: row.name,
      isActive: row.is_active !== false,
    }));
  } catch {
    return [];
  }
}

export async function getStageConfigs(
  stageIds: string[],
): Promise<Record<string, StageConfig>> {
  const configs: Record<string, StageConfig> = {};
  for (const id of stageIds) {
    configs[id] = { candidateIds: [], voterNims: [] };
  }
  if (stageIds.length === 0) return configs;

  try {
    const admin = getSupabaseAdmin();
    const { data: stageCandidates } = await admin
      .from("stage_candidates")
      .select("stage_id, candidate_id, sort_order")
      .in("stage_id", stageIds)
      .order("sort_order", { ascending: true });
    const { data: stageVoters } = await admin
      .from("stage_voters")
      .select("stage_id, nim")
      .in("stage_id", stageIds);

    for (const row of (stageCandidates ?? []) as {
      stage_id: string;
      candidate_id: number;
    }[]) {
      configs[row.stage_id]?.candidateIds.push(row.candidate_id);
    }
    for (const row of (stageVoters ?? []) as {
      stage_id: string;
      nim: string;
    }[]) {
      configs[row.stage_id]?.voterNims.push(row.nim);
    }
  } catch {
    // biarkan config kosong
  }

  return configs;
}

export async function getActiveStageResults(): Promise<ActiveStageResults> {
  try {
    const admin = getSupabaseAdmin();
    const { data: stageData } = await admin
      .from("voting_stage_summaries")
      .select("*")
      .eq("status", "active")
      .maybeSingle();

    if (!stageData) return null;
    const stage = mapStage(stageData as StageRow);

    const { data: stageCandidates } = await admin
      .from("stage_candidates")
      .select("candidate_id, vote_count, sort_order")
      .eq("stage_id", stage.id)
      .order("sort_order", { ascending: true });
    const { data: candidateRows } = await admin
      .from("candidates")
      .select("id, number, name");
    const candidateMap = new Map(
      ((candidateRows ?? []) as CandidateOption[]).map((row) => [
        row.id,
        row,
      ]),
    );

    const results = ((stageCandidates ?? []) as {
      candidate_id: number;
      vote_count: number;
    }[])
      .map((row) => {
        const candidate = candidateMap.get(row.candidate_id);
        return {
          id: row.candidate_id,
          number: candidate?.number ?? 0,
          name: candidate?.name ?? "-",
          voteCount: row.vote_count ?? 0,
          percent: 0,
        };
      })
      .sort((a, b) => a.number - b.number);

    const totalVotes = results.reduce((sum, row) => sum + row.voteCount, 0);
    for (const row of results) {
      row.percent = totalVotes > 0 ? (row.voteCount / totalVotes) * 100 : 0;
    }

    const { count: votedVoters } = await admin
      .from("stage_votes")
      .select("*", { count: "exact", head: true })
      .eq("stage_id", stage.id);

    let eligibleVoters = 0;
    if (stage.voterMode === "all") {
      const { count } = await admin
        .from("voters")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);
      eligibleVoters = count ?? 0;
    } else {
      const { data: selected } = await admin
        .from("stage_voters")
        .select("nim")
        .eq("stage_id", stage.id);
      const nims = ((selected ?? []) as { nim: string }[]).map(
        (row) => row.nim,
      );
      if (nims.length > 0) {
        const { count } = await admin
          .from("voters")
          .select("*", { count: "exact", head: true })
          .in("nim", nims)
          .eq("is_active", true);
        eligibleVoters = count ?? 0;
      }
    }

    return {
      stage,
      candidates: results,
      totalVotes,
      eligibleVoters,
      votedVoters: votedVoters ?? 0,
    };
  } catch {
    return null;
  }
}

export async function getDetailedStageResults(
  stageId: string,
): Promise<DetailedStageResults> {
  try {
    const admin = getSupabaseAdmin();
    const { data: stageData } = await admin
      .from("voting_stage_summaries")
      .select("*")
      .eq("id", stageId)
      .maybeSingle();

    if (!stageData) return null;
    const stage = mapStage(stageData as StageRow);

    const [{ data: stageCandidateRows }, { data: candidateRows }] =
      await Promise.all([
        admin
          .from("stage_candidates")
          .select("candidate_id, vote_count, sort_order")
          .eq("stage_id", stage.id)
          .order("sort_order", { ascending: true }),
        admin.from("candidates").select("id, number, name"),
      ]);

    const candidateMap = new Map(
      ((candidateRows ?? []) as CandidateOption[]).map((row) => [
        row.id,
        row,
      ]),
    );

    let eligibleVoterRows: { nim: string; name: string }[] = [];
    if (stage.voterMode === "all") {
      const { data } = await admin
        .from("voters")
        .select("nim, name")
        .eq("is_active", true)
        .order("nim", { ascending: true });
      eligibleVoterRows = (data ?? []) as { nim: string; name: string }[];
    } else {
      const { data: selectedRows } = await admin
        .from("stage_voters")
        .select("nim")
        .eq("stage_id", stage.id);
      const selectedNims = ((selectedRows ?? []) as { nim: string }[]).map(
        (row) => row.nim,
      );

      if (selectedNims.length > 0) {
        const { data } = await admin
          .from("voters")
          .select("nim, name")
          .in("nim", selectedNims)
          .eq("is_active", true)
          .order("nim", { ascending: true });
        eligibleVoterRows = (data ?? []) as { nim: string; name: string }[];
      }
    }

    const studentNameMap = await getStudentNameMap(
      eligibleVoterRows.map((voter) => voter.nim),
    );

    const { data: voteRows } = await admin
      .from("stage_votes")
      .select("nim, candidate_id, created_at")
      .eq("stage_id", stage.id)
      .order("created_at", { ascending: true });

    const votes = (voteRows ?? []) as {
      nim: string;
      candidate_id: number;
      created_at: string;
    }[];
    const voteMap = new Map(
      votes.map((vote) => [
        vote.nim,
        {
          candidateId: vote.candidate_id,
          votedAt: vote.created_at,
        },
      ]),
    );

    const participants = eligibleVoterRows
      .map((voter) => {
        const vote = voteMap.get(voter.nim);
        return {
          nim: voter.nim,
          name: formatResultParticipantName(
            studentNameMap.get(voter.nim) ?? voter.name,
          ),
          cohort: voter.nim.substring(0, 2) || "??",
          hasVoted: Boolean(vote),
          candidateId: vote?.candidateId ?? null,
          votedAt: vote?.votedAt ?? null,
        };
      })
      .sort((a, b) =>
        a.cohort === b.cohort
          ? a.nim.localeCompare(b.nim)
          : a.cohort.localeCompare(b.cohort),
      );

    const cohortMap = new Map<
      string,
      { year: string; total: number; voted: number; notVoted: number }
    >();
    for (const participant of participants) {
      const current = cohortMap.get(participant.cohort) ?? {
        year: participant.cohort,
        total: 0,
        voted: 0,
        notVoted: 0,
      };
      current.total += 1;
      if (participant.hasVoted) current.voted += 1;
      else current.notVoted += 1;
      cohortMap.set(participant.cohort, current);
    }

    const cohorts = [...cohortMap.values()]
      .map((cohort) => ({
        ...cohort,
        percent:
          cohort.total > 0 ? (cohort.voted / cohort.total) * 100 : 0,
      }))
      .sort((a, b) => a.year.localeCompare(b.year));

    const candidates = ((stageCandidateRows ?? []) as {
      candidate_id: number;
      vote_count: number;
    }[])
      .map((row) => {
        const candidate = candidateMap.get(row.candidate_id);
        const cohortsByCandidate: Record<string, number> = {};

        for (const participant of participants) {
          if (
            participant.hasVoted &&
            participant.candidateId === row.candidate_id
          ) {
            cohortsByCandidate[participant.cohort] =
              (cohortsByCandidate[participant.cohort] ?? 0) + 1;
          }
        }

        return {
          id: row.candidate_id,
          number: candidate?.number ?? 0,
          name: candidate?.name ?? "-",
          total: votes.filter(
            (vote) => vote.candidate_id === row.candidate_id,
          ).length,
          cohorts: cohortsByCandidate,
        };
      })
      .sort((a, b) => a.number - b.number);

    const totalVotes = votes.length;
    return {
      stage,
      candidates,
      cohorts,
      participants,
      totalVotes,
      eligibleVoters: participants.length,
      votedVoters: participants.filter((participant) => participant.hasVoted)
        .length,
    };
  } catch {
    return null;
  }
}

export async function getDetailedActiveStageResults(): Promise<DetailedStageResults> {
  try {
    const admin = getSupabaseAdmin();
    const { data: stageData } = await admin
      .from("voting_stage_summaries")
      .select("id")
      .eq("status", "active")
      .maybeSingle();

    if (!stageData) return null;
    return getDetailedStageResults((stageData as { id: string }).id);
  } catch {
    return null;
  }
}

export async function getAuditLogs(limit = 10): Promise<AuditLog[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("admin_audit_logs")
      .select("id, actor, action, target, details, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);

    return ((data ?? []) as {
      id: number;
      actor: string;
      action: string;
      target: string | null;
      details: unknown;
      created_at: string;
    }[]).map((row) => {
      const details =
        row.details && typeof row.details === "object"
          ? (row.details as { name?: unknown })
          : null;
      return {
        id: row.id,
        actor: row.actor,
        action: row.action,
        target: row.target,
        name:
          typeof details?.name === "string"
            ? details.name
            : (row.target ?? "-"),
        createdAt: row.created_at,
      };
    });
  } catch {
    return [];
  }
}

export async function getStageDashboardData(): Promise<{
  stages: StageSummary[];
  configs: Record<string, StageConfig>;
  candidates: CandidateOption[];
  voters: VoterOption[];
  activeResults: ActiveStageResults;
  auditLogs: AuditLog[];
}> {
  const [stages, candidates, voters, activeResults, auditLogs] =
    await Promise.all([
      getStageSummaries(),
      getCandidateOptions(),
      getVoterOptions(),
      getActiveStageResults(),
      getAuditLogs(100),
    ]);

  const configs = await getStageConfigs(stages.map((stage) => stage.id));

  return { stages, configs, candidates, voters, activeResults, auditLogs };
}
