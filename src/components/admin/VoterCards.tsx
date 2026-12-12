"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Pencil,
  Search,
  X,
} from "lucide-react";
import type { AdminVoter, VoterToken } from "@/lib/admin-data";
import { updateVoterName } from "@/actions/admin-voters";
import ResetPasswordButton from "./ResetPasswordButton";
import ToggleActiveButton from "./ToggleActiveButton";
import DeleteVoterButton from "./DeleteVoterButton";
import EmergencyTokenButton from "./EmergencyTokenButton";
import RestartSessionButton from "./RestartSessionButton";

function formatDate(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatTokenCreatedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `(${part("day")}/${part("month")}:${part("hour")}:${part("minute")})`;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt(`Salin ${label}:`, value);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Tersalin" : `Salin ${label}`}
      aria-label={`Salin ${label}`}
      className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

function Detail({
  label,
  value,
  mono,
  muted,
  copyLabel,
  emptyLabel,
}: {
  label: string;
  value: string | null;
  mono?: boolean;
  muted?: boolean;
  copyLabel?: string;
  emptyLabel?: string;
}) {
  const text = value && value.length > 0 ? value : emptyLabel || "-";

  return (
    <div className="flex items-center gap-2">
      <span className="w-[76px] shrink-0 text-[11px] text-slate-500">
        {label}
      </span>
      <span
        className={`min-w-0 flex-1 truncate text-right ${
          mono ? "font-mono" : ""
        } ${
          muted ? "text-[10px] text-slate-400" : "text-xs text-slate-700"
        }`}
        title={text}
      >
        {text}
      </span>
      {copyLabel && value ? (
        <CopyButton value={value} label={copyLabel} />
      ) : (
        <span className="w-5 shrink-0" />
      )}
    </div>
  );
}

export default function VoterCards({
  voters,
  tokens,
}: {
  voters: AdminVoter[];
  tokens: Record<string, VoterToken>;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "voted" | "not_voted"
  >("all");
  const [cohortFilter, setCohortFilter] = useState("all");
  const router = useRouter();
  const [editingNim, setEditingNim] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");

  const startEditName = (voter: AdminVoter) => {
    setEditingNim(voter.nim);
    setNameDraft(voter.name);
    setNameError("");
  };

  const cancelEditName = () => {
    setEditingNim(null);
    setNameDraft("");
    setNameError("");
  };

  const saveName = async (nim: string) => {
    setSavingName(true);
    setNameError("");

    const result = await updateVoterName(nim, nameDraft);
    setSavingName(false);

    if (!result.success) {
      setNameError(result.message);
      return;
    }

    setEditingNim(null);
    setNameDraft("");
    router.refresh();
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return voters.filter((voter) => {
      const matchesQuery =
        !q ||
        voter.name.toLowerCase().includes(q) ||
        voter.nim.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "voted" ? voter.hasVoted : !voter.hasVoted);
      const matchesCohort =
        cohortFilter === "all" ||
        voter.nim.substring(0, 2) === cohortFilter;
      return matchesQuery && matchesStatus && matchesCohort;
    });
  }, [voters, query, statusFilter, cohortFilter]);

  const cohorts = useMemo(
    () =>
      [...new Set(voters.map((voter) => voter.nim.substring(0, 2)))]
        .filter((cohort) => /^\d{2}$/.test(cohort))
        .sort((a, b) => a.localeCompare(b)),
    [voters],
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama atau NIM..."
              aria-label="Cari pemilih berdasarkan nama atau NIM"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as "all" | "voted" | "not_voted",
              )
            }
            aria-label="Filter status pemilihan"
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">Semua Status</option>
            <option value="voted">Sudah Memilih</option>
            <option value="not_voted">Belum Memilih</option>
          </select>
          <select
            value={cohortFilter}
            onChange={(event) => setCohortFilter(event.target.value)}
            aria-label="Filter angkatan"
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">Semua Angkatan</option>
            {cohorts.map((cohort) => (
              <option key={cohort} value={cohort}>
                Angkatan 20{cohort}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-slate-500">
          {filtered.length} dari {voters.length} pemilih
        </p>
      </div>

      {voters.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
          Belum ada data pemilih. Import JSON atau tambah manual di atas.
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
          Tidak ada pemilih yang cocok dengan &quot;{query}&quot;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((voter) => {
            const token = tokens[voter.nim];
            const tokenStatus = token
              ? token.isUsed
                ? { label: "Terpakai", className: "bg-slate-100 text-slate-500" }
                : token.isExpired
                  ? {
                      label: "Kedaluwarsa",
                      className: "bg-amber-50 text-amber-700",
                    }
                  : {
                      label: "Aktif",
                      className: "bg-emerald-50 text-emerald-700",
                    }
              : null;
            const initial = voter.name.trim().charAt(0).toUpperCase() || "?";

            return (
              <article
                key={voter.nim}
                className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                    {initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    {editingNim === voter.nim ? (
                      <div>
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={nameDraft}
                            onChange={(event) =>
                              setNameDraft(event.target.value)
                            }
                            maxLength={80}
                            autoFocus
                            className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900 outline-none focus:border-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => saveName(voter.nim)}
                            disabled={savingName}
                            title="Simpan nama"
                            className="shrink-0 rounded p-1 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-60"
                          >
                            {savingName ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditName}
                            disabled={savingName}
                            title="Batal"
                            className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400">
                          Maks 2 kata; kata berikutnya jadi inisial (mis.
                          Ardhan Satria W.).
                        </p>
                        {nameError && (
                          <p className="mt-1 text-[10px] text-red-600">
                            {nameError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <h3
                          className="truncate text-sm font-semibold text-slate-900"
                          title={voter.name}
                        >
                          {voter.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => startEditName(voter)}
                          title="Ubah nama"
                          className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          voter.hasVoted
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {voter.hasVoted ? "Sudah memilih" : "Belum memilih"}
                      </span>
                      {!voter.isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          Nonaktif
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-slate-500">
                        {voter.nim}
                      </span>
                      <CopyButton value={voter.nim} label="NIM" />
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                  <Detail
                    label="Password"
                    value={voter.passwordPlain}
                    mono
                    copyLabel="password"
                  />

                  <div className="flex items-center gap-2">
                    <span className="w-[76px] shrink-0 text-[11px] text-slate-500">
                      Token Voting
                    </span>
                    {token && tokenStatus ? (
                      <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
                        {formatTokenCreatedAt(token.createdAt) && (
                          <span
                            className="shrink-0 font-mono text-[9px] text-slate-400"
                            title={`Token dibuat ${formatDate(token.createdAt)}`}
                          >
                            {formatTokenCreatedAt(token.createdAt)}
                          </span>
                        )}
                        <code
                          className="truncate font-mono text-xs font-bold text-slate-800"
                          title={
                            token.expiresAt
                              ? `${token.token} · berlaku sampai ${formatDate(token.expiresAt)}`
                              : token.token
                          }
                        >
                          {token.token}
                        </code>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium ${tokenStatus.className}`}
                        >
                          {tokenStatus.label}
                        </span>
                        <CopyButton value={token.token} label="token voting" />
                      </div>
                    ) : (
                      <>
                        <span className="flex-1 text-right text-xs text-slate-400">
                          -
                        </span>
                        <span className="w-5 shrink-0" />
                      </>
                    )}
                  </div>

                  <Detail
                    label="Device ID"
                    value={voter.deviceId}
                    mono
                    copyLabel="device ID"
                    emptyLabel="Belum login"
                  />
                  <Detail
                    label="Telegram"
                    value={
                      voter.telegramChatId === null ||
                      voter.telegramChatId === undefined
                        ? null
                        : String(voter.telegramChatId)
                    }
                    mono
                  />
                  <div className="flex items-center gap-2">
                    <span className="w-[76px] shrink-0 text-[11px] text-slate-500">
                      PDDIKTI
                    </span>
                    <a
                      href={`https://pddikti.kemdiktisaintek.go.id/search/${encodeURIComponent(
                        voter.nim,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      title={`Cari NIM ${voter.nim} di PDDIKTI`}
                      className="flex min-w-0 flex-1 items-center justify-end gap-1 truncate text-xs font-medium text-blue-600 hover:underline"
                    >
                      Cari di PDDIKTI
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                  <Detail
                    label="Hash"
                    value={voter.passwordHash}
                    mono
                    muted
                  />
                </div>

                <div className="mt-auto border-t border-slate-100 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <ResetPasswordButton nim={voter.nim} />
                    <RestartSessionButton
                      nim={voter.nim}
                      name={voter.name}
                    />
                    <EmergencyTokenButton
                      nim={voter.nim}
                      hasVoted={voter.hasVoted}
                    />
                    <ToggleActiveButton
                      nim={voter.nim}
                      active={voter.isActive}
                    />
                    <DeleteVoterButton nim={voter.nim} name={voter.name} />
                  </div>
                  <p
                    className="mt-2 text-[11px] text-slate-500"
                    title={voter.createdAt ?? ""}
                  >
                    Dibuat {formatDate(voter.createdAt)}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
