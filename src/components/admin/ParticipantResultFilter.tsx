"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { StageParticipant } from "@/lib/stage-data";

type Props = {
  participants: StageParticipant[];
  renderRows: (
    participants: StageParticipant[],
  ) => React.ReactNode;
};

export default function ParticipantResultFilter({
  participants,
  renderRows,
}: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "voted" | "not_voted">("all");
  const [cohort, setCohort] = useState("all");

  const cohorts = useMemo(
    () =>
      [...new Set(participants.map((participant) => participant.cohort))]
        .filter((value) => /^\d{2}$/.test(value))
        .sort((a, b) => a.localeCompare(b)),
    [participants],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return participants.filter((participant) => {
      const matchesQuery =
        !normalized ||
        participant.name.toLowerCase().includes(normalized) ||
        participant.nim.toLowerCase().includes(normalized);
      const matchesStatus =
        status === "all" ||
        (status === "voted" ? participant.hasVoted : !participant.hasVoted);
      const matchesCohort =
        cohort === "all" || participant.cohort === cohort;
      return matchesQuery && matchesStatus && matchesCohort;
    });
  }, [participants, query, status, cohort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama atau NIM..."
            aria-label="Cari peserta berdasarkan nama atau NIM"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <select
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as "all" | "voted" | "not_voted")
          }
          aria-label="Filter status pemilihan"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          <option value="all">Semua Status</option>
          <option value="voted">Sudah Memilih</option>
          <option value="not_voted">Belum Memilih</option>
        </select>
        <select
          value={cohort}
          onChange={(event) => setCohort(event.target.value)}
          aria-label="Filter angkatan"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          <option value="all">Semua Angkatan</option>
          {cohorts.map((value) => (
            <option key={value} value={value}>
              Angkatan 20{value}
            </option>
          ))}
        </select>
        <span className="self-center text-xs text-slate-500">
          {filtered.length} dari {participants.length} peserta
        </span>
      </div>
      {renderRows(filtered)}
    </div>
  );
}
