import { getSupabaseAdmin } from "@/lib/supabase";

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
