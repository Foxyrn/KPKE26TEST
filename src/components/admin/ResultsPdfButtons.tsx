"use client";

import { useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Download, FileText, Loader2, Table2 } from "lucide-react";
import type { DetailedStageResults } from "@/lib/stage-data";

type ResultsPdfButtonsProps = {
  data: DetailedStageResults;
  compact?: boolean;
};

function formatDate(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function addStageHeader(doc: jsPDF, data: NonNullable<DetailedStageResults>) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("KPK 2026 - Hasil Pemilihan", 14, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Tahap: ${data.stage.name}`, 14, 24);
  doc.text(`Mulai: ${formatDate(data.stage.startedAt ?? data.stage.scheduledStart)}`, 14, 30);
  doc.text(
    `Berakhir: ${formatDate(data.stage.endedAt ?? data.stage.scheduledEnd)}`,
    14,
    36,
  );
  doc.text(`Status: ${data.stage.status}`, 14, 42);
}

function stageFilename(stageName: string, suffix: string): string {
  const safeName = stageName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `kpk26-${safeName || "voting"}-${suffix}.pdf`;
}

export default function ResultsPdfButtons({
  data,
  compact = false,
}: ResultsPdfButtonsProps) {
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  if (!data) {
    return (
      <p className="text-xs text-slate-500">
        PDF dapat diunduh saat ada tahap voting aktif.
      </p>
    );
  }

  const downloadCandidateResult = () => {
    setCandidateLoading(true);
    try {
      const doc = new jsPDF();
      addStageHeader(doc, data);

      doc.setFont("helvetica", "bold");
      doc.text("Ringkasan", 14, 51);
      autoTable(doc, {
        startY: 55,
        head: [["Keterangan", "Jumlah"]],
        body: [
          [
            "Pemilih yang sudah memilih",
            `${data.votedVoters} (${data.eligibleVoters > 0 ? ((data.votedVoters / data.eligibleVoters) * 100).toFixed(1) : "0.0"}%)`,
          ],
          [
            "Pemilih yang belum memilih",
            `${data.eligibleVoters - data.votedVoters} (${data.eligibleVoters > 0 ? (((data.eligibleVoters - data.votedVoters) / data.eligibleVoters) * 100).toFixed(1) : "0.0"}%)`,
          ],
          ["Total pemilih", `${data.eligibleVoters} (100.0%)`],
          [
            "Total suara sah",
            `${data.totalVotes} (${data.eligibleVoters > 0 ? ((data.totalVotes / data.eligibleVoters) * 100).toFixed(1) : "0.0"}%)`,
          ],
        ],
        styles: { fontSize: 9 },
      });

      const candidateBody = data.candidates.map((candidate) => [
        `Paslon ${candidate.number} - ${candidate.name}`,
        String(candidate.total),
        data.totalVotes > 0
          ? `${((candidate.total / data.totalVotes) * 100).toFixed(1)}%`
          : "0.0%",
      ]);

      autoTable(doc, {
        startY: (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
          ? (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable!.finalY + 10
          : 100,
        head: [["Kandidat", "Suara", "Persentase"]],
        body: candidateBody,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [30, 64, 175] },
      });

      const cohortBody = data.candidates.flatMap((candidate) =>
        data.cohorts.map((cohort, cohortIndex) => [
          cohortIndex === 0
            ? {
                content: `Paslon ${candidate.number} - ${candidate.name}`,
                rowSpan: data.cohorts.length,
              }
            : "",
          `20${cohort.year}`,
          String(candidate.cohorts[cohort.year] ?? 0),
        ]),
      );

      const firstTableEnd =
        (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
          ?.finalY ?? 130;
      autoTable(doc, {
        startY: firstTableEnd + 10,
        head: [["Kandidat", "Angkatan", "Suara"]],
        body: cohortBody,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [30, 64, 175] },
      });

      doc.save(stageFilename(data.stage.name, "hasil-voting"));
    } finally {
      setCandidateLoading(false);
    }
  };

  const downloadDetailResult = () => {
    setDetailLoading(true);
    try {
      const doc = new jsPDF({ orientation: "landscape" });
      addStageHeader(doc, data);

      const cohorts = [...data.cohorts].sort((a, b) =>
        a.year.localeCompare(b.year),
      );
      autoTable(doc, {
        startY: 48,
        head: [["Status Umum", "Jumlah"]],
        body: [
          [
            "Sudah Memilih",
            `${data.votedVoters} (${data.eligibleVoters > 0 ? ((data.votedVoters / data.eligibleVoters) * 100).toFixed(1) : "0.0"}%)`,
          ],
          [
            "Belum Memilih",
            `${data.eligibleVoters - data.votedVoters} (${data.eligibleVoters > 0 ? (((data.eligibleVoters - data.votedVoters) / data.eligibleVoters) * 100).toFixed(1) : "0.0"}%)`,
          ],
          ["Total Pemilih", `${data.eligibleVoters} (100.0%)`],
        ],
        styles: { fontSize: 9 },
        headStyles: { fillColor: [30, 64, 175] },
      });

      const generalTableEnd =
        (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
          ?.finalY ?? 75;
      autoTable(doc, {
        startY: generalTableEnd + 8,
        head: [["Angkatan", "Sudah", "Belum", "Total", "Partisipasi"]],
        body: cohorts.map((cohort) => [
          `20${cohort.year}`,
          String(cohort.voted),
          String(cohort.notVoted),
          String(cohort.total),
          `${cohort.percent.toFixed(1)}%`,
        ]),
        styles: { fontSize: 9 },
      });

      const participantBody = cohorts.flatMap((cohort) =>
        data.participants
          .filter((participant) => participant.cohort === cohort.year)
          .map((participant) => [
            `20${cohort.year}`,
            participant.nim,
            participant.name,
            participant.hasVoted ? "Sudah" : "Belum",
            participant.votedAt
              ? formatDate(participant.votedAt)
              : "-",
          ]),
      );

      const summaryEnd =
        (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
          ?.finalY ?? 80;
      autoTable(doc, {
        startY: summaryEnd + 10,
        head: [["Angkatan", "NIM", "Nama", "Status", "Waktu Voting"]],
        body: participantBody,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [30, 64, 175] },
      });

      doc.save(stageFilename(data.stage.name, "data-lengkap"));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={downloadCandidateResult}
        disabled={candidateLoading || detailLoading}
        title="Cetak Ringkasan Hasil Voting Kandidat"
        aria-label="Cetak Ringkasan Hasil Voting Kandidat"
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {candidateLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : compact ? (
          <FileText className="h-4 w-4" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {compact ? null : "Hasil Voting Kandidat"}
      </button>
      <button
        type="button"
        onClick={downloadDetailResult}
        disabled={candidateLoading || detailLoading}
        title="Cetak Data Lengkap Peserta"
        aria-label="Cetak Data Lengkap Peserta"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {detailLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : compact ? (
          <Table2 className="h-4 w-4" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {compact ? null : "Data Lengkap"}
      </button>
    </div>
  );
}
