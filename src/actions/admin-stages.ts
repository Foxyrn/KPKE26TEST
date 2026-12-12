"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getDetailedStageResults } from "@/lib/stage-data";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function actor(): string {
  return process.env.ADMIN_USERNAME || "admin";
}

async function audit(
  action: string,
  target: string,
  details: Record<string, unknown> = {},
) {
  try {
    const admin = getSupabaseAdmin();
    await admin.from("admin_audit_logs").insert({
      actor: actor(),
      action,
      target,
      details,
    });
  } catch {
    // audit tidak boleh menggagalkan aksi utama
  }
}

function revalidateStages() {
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/results");
  revalidatePath("/");
  revalidatePath("/voting");
}

export async function createStage(formData: FormData) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { success: false, message: "Nama tahap wajib diisi." };
  }
  if (name.length > 80) {
    return { success: false, message: "Nama tahap maksimal 80 karakter." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("voting_stages")
      .insert({ name, status: "draft" })
      .select("id")
      .single();

    if (error || !data) {
      return {
        success: false,
        message: error?.message ?? "Gagal membuat tahap.",
      };
    }

    await audit("stage.create", data.id as string, { name });
    revalidateStages();
    return { success: true, message: `Tahap "${name}" dibuat.` };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal membuat tahap.",
    };
  }
}

export async function saveStageConfig(input: {
  stageId: string;
  name: string;
  voterMode: "all" | "selected";
  candidateIds: number[];
  voterNims: string[];
}) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }
  if (!UUID_PATTERN.test(input.stageId)) {
    return { success: false, message: "ID tahap tidak valid." };
  }

  const name = input.name.trim();
  if (!name) {
    return { success: false, message: "Nama tahap wajib diisi." };
  }
  if (input.voterMode !== "all" && input.voterMode !== "selected") {
    return { success: false, message: "Mode pemilih tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: stage } = await admin
      .from("voting_stages")
      .select("id, status")
      .eq("id", input.stageId)
      .maybeSingle();

    if (!stage) {
      return { success: false, message: "Tahap tidak ditemukan." };
    }
    if (stage.status !== "draft") {
      return {
        success: false,
        message: "Konfigurasi hanya bisa diubah saat tahap masih draft.",
      };
    }

    const candidateIds = [...new Set(input.candidateIds)].filter(
      (id) => Number.isInteger(id) && id > 0,
    );
    const voterNims = [...new Set(input.voterNims.map((nim) => nim.trim()))]
      .filter(Boolean);

    const { error: updateError } = await admin
      .from("voting_stages")
      .update({ name, voter_mode: input.voterMode, updated_at: new Date().toISOString() })
      .eq("id", input.stageId);

    if (updateError) {
      return { success: false, message: updateError.message };
    }

    const { error: clearCandidatesError } = await admin
      .from("stage_candidates")
      .delete()
      .eq("stage_id", input.stageId);
    if (clearCandidatesError) {
      return { success: false, message: clearCandidatesError.message };
    }

    if (candidateIds.length > 0) {
      const { error } = await admin.from("stage_candidates").insert(
        candidateIds.map((candidateId, index) => ({
          stage_id: input.stageId,
          candidate_id: candidateId,
          sort_order: index + 1,
        })),
      );
      if (error) return { success: false, message: error.message };
    }

    const { error: clearVotersError } = await admin
      .from("stage_voters")
      .delete()
      .eq("stage_id", input.stageId);
    if (clearVotersError) {
      return { success: false, message: clearVotersError.message };
    }

    if (input.voterMode === "selected" && voterNims.length > 0) {
      const { error } = await admin.from("stage_voters").insert(
        voterNims.map((nim) => ({
          stage_id: input.stageId,
          nim,
        })),
      );
      if (error) return { success: false, message: error.message };
    }

    await audit("stage.config", input.stageId, {
      name,
      voterMode: input.voterMode,
      candidateCount: candidateIds.length,
      voterCount: input.voterMode === "selected" ? voterNims.length : "all",
    });
    revalidateStages();
    return {
      success: true,
      message:
        input.voterMode === "selected"
          ? `Konfigurasi tahap disimpan (${candidateIds.length} kandidat, ${voterNims.length} pemilih).`
          : `Konfigurasi tahap disimpan (${candidateIds.length} kandidat, semua pemilih).`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menyimpan konfigurasi tahap.",
    };
  }
}

async function setStageStatus(stageId: string, status: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }
  if (!UUID_PATTERN.test(stageId)) {
    return { success: false, message: "ID tahap tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: stage } = await admin
      .from("voting_stages")
      .select("id, name, status, voter_mode")
      .eq("id", stageId)
      .maybeSingle();

    if (!stage) {
      return { success: false, message: "Tahap tidak ditemukan." };
    }

    if (status === "active") {
      const { count: candidateCount } = await admin
        .from("stage_candidates")
        .select("*", { count: "exact", head: true })
        .eq("stage_id", stageId);
      if ((candidateCount ?? 0) === 0) {
        return {
          success: false,
          message: "Pilih minimal satu kandidat sebelum memulai tahap.",
        };
      }

      if (stage.voter_mode === "selected") {
        const { data: selected } = await admin
          .from("stage_voters")
          .select("nim")
          .eq("stage_id", stageId);
        const nims = ((selected ?? []) as { nim: string }[]).map(
          (row) => row.nim,
        );
        if (nims.length === 0) {
          return {
            success: false,
            message: "Pilih minimal satu pemilih sebelum memulai tahap.",
          };
        }
        const { count } = await admin
          .from("voters")
          .select("*", { count: "exact", head: true })
          .in("nim", nims)
          .eq("is_active", true);
        if ((count ?? 0) === 0) {
          return {
            success: false,
            message: "Tidak ada pemilih aktif pada tahap ini.",
          };
        }
      } else {
        const { count } = await admin
          .from("voters")
          .select("*", { count: "exact", head: true })
          .eq("is_active", true);
        if ((count ?? 0) === 0) {
          return {
            success: false,
            message: "Tidak ada pemilih aktif.",
          };
        }
      }
    }

    const { data, error } = await admin.rpc("set_voting_stage_status", {
      p_stage_id: stageId,
      p_status: status,
    });

    if (error) {
      return { success: false, message: error.message };
    }
    const result = data as { success?: boolean; message?: string } | null;
    if (!result?.success) {
      return {
        success: false,
        message: result?.message ?? "Gagal mengubah status tahap.",
      };
    }

    const action =
      status === "active"
        ? stage.status === "paused"
          ? "stage.resume"
          : "stage.start"
        : status === "paused"
          ? "stage.pause"
          : "stage.end";

    await audit(action, stageId, { name: stage.name, status });
    revalidateStages();
    return {
      success: true,
      message:
        status === "active"
          ? `Tahap "${stage.name}" diaktifkan.`
          : status === "paused"
            ? `Tahap "${stage.name}" dijeda.`
            : `Tahap "${stage.name}" diakhiri.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal mengubah status tahap.",
    };
  }
}

export async function startStage(stageId: string) {
  return setStageStatus(stageId, "active");
}

export async function pauseStage(stageId: string) {
  return setStageStatus(stageId, "paused");
}

export async function resumeStage(stageId: string) {
  return setStageStatus(stageId, "active");
}

export async function endStage(stageId: string) {
  return setStageStatus(stageId, "ended");
}

export async function getStageResultsForPrint(stageId: string) {
  if (!(await getAdminSession())) return null;
  if (!UUID_PATTERN.test(stageId)) return null;
  return getDetailedStageResults(stageId);
}

export async function deleteStage(stageId: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }
  if (!UUID_PATTERN.test(stageId)) {
    return { success: false, message: "ID tahap tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: stage } = await admin
      .from("voting_stages")
      .select("id, name, status")
      .eq("id", stageId)
      .maybeSingle();

    if (!stage) {
      return { success: false, message: "Tahap tidak ditemukan." };
    }
    if (stage.status === "active") {
      return {
        success: false,
        message: "Tahap aktif tidak bisa dihapus. Jeda atau akhiri tahap terlebih dahulu.",
      };
    }

    const { error } = await admin
      .from("voting_stages")
      .delete()
      .eq("id", stageId);
    if (error) return { success: false, message: error.message };

    await audit("stage.delete", stageId, { name: stage.name });
    revalidateStages();
    return { success: true, message: `Tahap "${stage.name}" dihapus.` };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal menghapus tahap.",
    };
  }
}
