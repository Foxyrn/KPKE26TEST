"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, Pause, Play, Plus, Settings2, Square, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createStage,
  deleteStage,
  endStage,
  pauseStage,
  resumeStage,
  saveStageConfig,
  startStage,
} from "@/actions/admin-stages";
import type {
  CandidateOption,
  StageConfig,
  StageSummary,
  VoterOption,
} from "@/lib/stage-data";
import StagePrintActions from "./StagePrintActions";

type Message = { type: "success" | "error"; text: string } | null;

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  active: "bg-emerald-50 text-emerald-700",
  paused: "bg-amber-50 text-amber-700",
  ended: "bg-slate-200 text-slate-500",
};

const statusLabels: Record<string, string> = {
  draft: "Draft",
  active: "Aktif",
  paused: "Dijeda",
  ended: "Selesai",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

const buttonClass =
  "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60";

export default function StageManager({
  stages,
  configs,
  candidates,
  voters,
}: {
  stages: StageSummary[];
  configs: Record<string, StageConfig>;
  candidates: CandidateOption[];
  voters: VoterOption[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [editorName, setEditorName] = useState("");
  const [editorCandidates, setEditorCandidates] = useState<number[]>([]);
  const [voterMode, setVoterMode] = useState<"all" | "selected">("all");
  const [selectedNims, setSelectedNims] = useState<string[]>([]);
  const [voterQuery, setVoterQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StageSummary | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleting, setDeleting] = useState(false);

  const filteredVoters = useMemo(() => {
    const query = voterQuery.trim().toLowerCase();
    if (!query) return voters;
    return voters.filter(
      (voter) =>
        voter.name.toLowerCase().includes(query) ||
        voter.nim.toLowerCase().includes(query),
    );
  }, [voters, voterQuery]);

  const selectedStage = stages.find((stage) => stage.id === selectedStageId);
  const previousStage = selectedStage
    ? [...stages]
        .filter(
          (stage) =>
            stage.id !== selectedStage.id &&
            new Date(stage.createdAt).getTime() <
              new Date(selectedStage.createdAt).getTime(),
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime(),
        )[0]
    : undefined;

  const openConfig = (stage: StageSummary) => {
    const config = configs[stage.id] ?? {
      candidateIds: [],
      voterNims: [],
    };
    setSelectedStageId(stage.id);
    setEditorName(stage.name);
    setEditorCandidates(config.candidateIds);
    setVoterMode(stage.voterMode);
    setSelectedNims(config.voterNims);
    setVoterQuery("");
    setMessage(null);
  };

  const toggleCandidate = (id: number) => {
    setEditorCandidates((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const toggleNim = (nim: string) => {
    setSelectedNims((current) =>
      current.includes(nim)
        ? current.filter((item) => item !== nim)
        : [...current, nim],
    );
  };

  const selectAllFiltered = () => {
    setSelectedNims((current) => [
      ...new Set([...current, ...filteredVoters.map((voter) => voter.nim)]),
    ]);
  };

  const copyPreviousVoters = () => {
    if (!previousStage) return;
    setVoterMode(previousStage.voterMode);
    setSelectedNims(
      previousStage.voterMode === "selected"
        ? (configs[previousStage.id]?.voterNims ?? [])
        : [],
    );
    setMessage({
      type: "success",
      text: `Pemilih disalin dari tahap "${previousStage.name}". Simpan untuk menerapkan.`,
    });
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;

    setCreating(true);
    setMessage(null);
    const formData = new FormData();
    formData.set("name", value);
    const result = await createStage(formData);
    setCreating(false);
    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      setName("");
      router.refresh();
    }
  };

  const runStageAction = async (
    action: (id: string) => Promise<{ success: boolean; message: string }>,
    stage: StageSummary,
    key: string,
    confirmText?: string,
  ) => {
    if (confirmText && !window.confirm(confirmText)) return;

    setActionLoading(stage.id);
    setMessage(null);
    const result = await action(stage.id);
    setActionLoading(null);
    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      setSelectedStageId(null);
      router.refresh();
    }
  };

  const openDeleteModal = (stage: StageSummary) => {
    setDeleteTarget(stage);
    setDeleteName("");
    setMessage(null);
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteName("");
  };

  const handleDeleteStage = async () => {
    if (!deleteTarget) return;
    if (deleteName !== deleteTarget.name) {
      setMessage({
        type: "error",
        text: `Ketik nama tahap "${deleteTarget.name}" dengan tepat untuk menghapus.`,
      });
      return;
    }

    setDeleting(true);
    setMessage(null);
    const result = await deleteStage(deleteTarget.id);
    setDeleting(false);

    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      setDeleteTarget(null);
      setDeleteName("");
      setSelectedStageId(null);
      router.refresh();
    }
  };

  const handleSaveConfig = async () => {
    if (!selectedStageId) return;
    setSaving(true);
    setMessage(null);

    const result = await saveStageConfig({
      stageId: selectedStageId,
      name: editorName,
      voterMode,
      candidateIds: editorCandidates,
      voterNims: voterMode === "selected" ? selectedNims : [],
    });

    setSaving(false);
    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      setSelectedStageId(null);
      router.refresh();
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Tahapan Voting
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Buat tahap, pilih kandidat dan pemilih, lalu mulai/jeda/akhiri.
            Hanya satu tahap yang bisa aktif dalam satu waktu.
          </p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nama tahap, mis. Putaran 1"
          className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={creating || !name.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Buat Tahap
        </button>
      </form>

      {message && (
        <p
          className={`mt-3 text-xs ${
            message.type === "success" ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="mt-4 space-y-3">
        {stages.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-6 text-center text-xs text-slate-500">
            Belum ada tahap. Buat tahap pertama di atas.
          </p>
        ) : (
          stages.map((stage) => {
            const busy = actionLoading === stage.id;
            return (
              <div
                key={stage.id}
                className="rounded-lg border border-slate-200 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {stage.name}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          statusStyles[stage.status] ?? statusStyles.draft
                        }`}
                      >
                        {statusLabels[stage.status] ?? stage.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {stage.candidateCount} kandidat ·{" "}
                      {stage.voterMode === "all"
                        ? "Semua pemilih"
                        : `${stage.selectedVoterCount} pemilih dipilih`}
                      {stage.startedAt
                        ? ` · Mulai ${formatDate(stage.startedAt)}`
                        : ""}
                      {stage.endedAt
                        ? ` · Selesai ${formatDate(stage.endedAt)}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {stage.status === "draft" && (
                      <>
                        <button
                          type="button"
                          onClick={() => openConfig(stage)}
                          className={`${buttonClass} border-slate-300 text-slate-700 hover:bg-slate-50`}
                        >
                          <Settings2 className="h-3 w-3" />
                          Atur
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runStageAction(
                              startStage,
                              stage,
                              "start",
                              `Mulai tahap "${stage.name}"?`,
                            )
                          }
                          className={`${buttonClass} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          Mulai
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openDeleteModal(stage)}
                          className={`${buttonClass} border-red-200 text-red-600 hover:bg-red-50`}
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </>
                    )}

                    {stage.status === "active" && (
                      <>
                        <StagePrintActions stageId={stage.id} />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runStageAction(pauseStage, stage, "pause")
                          }
                          className={`${buttonClass} border-amber-200 text-amber-700 hover:bg-amber-50`}
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Pause className="h-3 w-3" />
                          )}
                          Jeda
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runStageAction(
                              endStage,
                              stage,
                              "end",
                              `Akhiri tahap "${stage.name}"? Setelah diakhiri tidak bisa diaktifkan lagi.`,
                            )
                          }
                          className={`${buttonClass} border-red-200 text-red-600 hover:bg-red-50`}
                        >
                          <Square className="h-3 w-3" />
                          Akhiri
                        </button>
                      </>
                    )}

                    {stage.status === "paused" && (
                      <>
                        <StagePrintActions stageId={stage.id} />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runStageAction(resumeStage, stage, "resume")
                          }
                          className={`${buttonClass} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          Lanjutkan
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runStageAction(
                              endStage,
                              stage,
                              "end",
                              `Akhiri tahap "${stage.name}"?`,
                            )
                          }
                          className={`${buttonClass} border-red-200 text-red-600 hover:bg-red-50`}
                        >
                          <Square className="h-3 w-3" />
                          Akhiri
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openDeleteModal(stage)}
                          className={`${buttonClass} border-red-200 text-red-600 hover:bg-red-50`}
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </>
                    )}

                    {stage.status === "ended" && (
                      <>
                        <StagePrintActions stageId={stage.id} />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openDeleteModal(stage)}
                          className={`${buttonClass} border-red-200 text-red-600 hover:bg-red-50`}
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {selectedStageId === stage.id && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        Nama tahap
                      </span>
                      <input
                        type="text"
                        value={editorName}
                        onChange={(event) => setEditorName(event.target.value)}
                        className="mt-1 h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                      />
                    </label>

                    <div className="mt-3">
                      <p className="text-[11px] font-medium text-slate-600">
                        Kandidat yang tampil
                      </p>
                      <div className="mt-1 grid gap-1 sm:grid-cols-2">
                        {candidates.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            Belum ada kandidat.
                          </p>
                        ) : (
                          candidates.map((candidate) => (
                            <label
                              key={candidate.id}
                              className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700"
                            >
                              <input
                                type="checkbox"
                                checked={editorCandidates.includes(candidate.id)}
                                onChange={() => toggleCandidate(candidate.id)}
                              />
                              <span className="font-mono text-[10px] text-slate-500">
                                #{candidate.number}
                              </span>
                              <span className="min-w-0 truncate">
                                {candidate.name}
                              </span>
                            </label>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="mt-3">
                      <p className="text-[11px] font-medium text-slate-600">
                        Pemilih
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-700">
                        <label className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={voterMode === "all"}
                            onChange={() => setVoterMode("all")}
                          />
                          Semua pemilih
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={voterMode === "selected"}
                            onChange={() => setVoterMode("selected")}
                          />
                          Pilih pemilih
                        </label>
                        {previousStage && (
                          <button
                            type="button"
                            onClick={copyPreviousVoters}
                            className="text-[11px] font-medium text-blue-600 hover:underline"
                          >
                            Salin dari tahap &quot;{previousStage.name}&quot;
                          </button>
                        )}
                      </div>
                    </div>

                    {voterMode === "selected" && (
                      <div className="mt-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={voterQuery}
                            onChange={(event) => setVoterQuery(event.target.value)}
                            placeholder="Cari nama atau NIM..."
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 outline-none focus:border-blue-500 sm:max-w-xs"
                          />
                          <button
                            type="button"
                            onClick={selectAllFiltered}
                            className="text-[11px] font-medium text-blue-600 hover:underline"
                          >
                            Pilih semua hasil filter
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedNims([])}
                            className="text-[11px] font-medium text-slate-500 hover:underline"
                          >
                            Kosongkan
                          </button>
                          <span className="text-[11px] text-slate-500">
                            {selectedNims.length} dipilih
                          </span>
                        </div>
                        <div className="mt-2 max-h-64 overflow-auto rounded-md border border-slate-200 bg-white">
                          {filteredVoters.length === 0 ? (
                            <p className="px-3 py-4 text-center text-xs text-slate-500">
                              Tidak ada pemilih yang cocok.
                            </p>
                          ) : (
                            filteredVoters.map((voter) => (
                              <label
                                key={voter.nim}
                                className="flex items-center gap-2 border-b border-slate-100 px-3 py-1.5 text-xs text-slate-700 last:border-b-0"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedNims.includes(voter.nim)}
                                  onChange={() => toggleNim(voter.nim)}
                                />
                                <span className="min-w-0 flex-1 truncate">
                                  {voter.name}
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                                  {voter.nim}
                                </span>
                                {!voter.isActive && (
                                  <span className="shrink-0 rounded bg-rose-50 px-1 text-[9px] font-medium text-rose-600">
                                    nonaktif
                                  </span>
                                )}
                              </label>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveConfig}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Simpan Konfigurasi
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedStageId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-stage-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDeleteModal();
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="delete-stage-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Hapus tahap voting
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Tindakan ini menghapus konfigurasi, suara, dan data peserta tahap ini secara permanen.
                </p>
              </div>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-4 block">
              <span className="text-xs text-slate-600">
                Ketik nama tahap{" "}
                <strong className="font-semibold text-slate-900">
                  {deleteTarget.name}
                </strong>{" "}
                untuk konfirmasi.
              </span>
              <input
                type="text"
                value={deleteName}
                onChange={(event) => setDeleteName(event.target.value)}
                placeholder={deleteTarget.name}
                autoFocus
                disabled={deleting}
                className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>

            {message && (
              <p
                className={`mt-3 text-xs ${
                  message.type === "success"
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {message.text}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteStage}
                disabled={deleting || deleteName !== deleteTarget.name}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {deleting ? "Menghapus..." : "Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}

    </section>
  );
}
