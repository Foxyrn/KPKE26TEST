import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import LiveRefresh from "@/components/admin/LiveRefresh";
import StageAuditLog from "@/components/admin/StageAuditLog";
import StageManager from "@/components/admin/StageManager";
import { getAdminOverview } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";
import { formatSchedule } from "@/lib/format";
import { getStageDashboardData } from "@/lib/stage-data";

export const metadata = {
  title: "Dashboard Admin",
};

export default async function AdminDashboardPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const [data, stageData] = await Promise.all([
    getAdminOverview(),
    getStageDashboardData(),
  ]);
  const activeResults = stageData.activeResults;
  const isOpen = data.voting.status === "open";
  const activeStageName = activeResults?.stage.name ?? "";
  const totalVoters = activeResults?.eligibleVoters ?? data.totalVoters;
  const totalVoted = activeResults?.votedVoters ?? data.totalVoted;
  const totalNotVoted = Math.max(0, totalVoters - totalVoted);
  const participation =
    totalVoters > 0
      ? `${((totalVoted / totalVoters) * 100).toFixed(1)}%`
      : "0%";
  const displayCandidates =
    activeResults?.candidates ?? data.candidates;
  const totalVotes = activeResults?.totalVotes ?? data.totalVotes;
  const leading = [...displayCandidates].sort(
    (a, b) => b.voteCount - a.voteCount,
  )[0];

  const stats = [
    {
      label: "Total Pemilih",
      value: totalVoters,
      icon: Users,
    },
    {
      label: "Sudah Memilih",
      value: totalVoted,
      icon: CheckCircle2,
    },
    {
      label: "Belum Memilih",
      value: totalNotVoted,
      icon: Clock,
    },
    {
      label: "Partisipasi",
      value: participation,
      icon: BarChart3,
    },
  ];

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">
              Ringkasan pemilihan Ketua Himpunan Mahasiswa Elektro 2026.
            </p>
          </div>
          <LiveRefresh intervalMs={15_000} />
        </header>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {stat.label}
                </p>
                <stat.icon className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Tahap Aktif
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  isOpen
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isOpen ? "Aktif" : "Tidak Ada"}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-600">
              {activeStageName
                ? `Tahap: ${activeStageName}`
                : "Belum ada tahap yang diaktifkan."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {data.voting.start && data.voting.end
                ? `${formatSchedule(data.voting.start)} – ${formatSchedule(
                    data.voting.end,
                  )}`
                : "Jadwal belum diatur."}
            </p>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Perolehan suara sah tahap aktif
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {totalVotes}
              </p>
            </div>

            {leading && totalVotes > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
                <TrendingUp className="h-4 w-4 shrink-0 text-amber-600" />
                <span className="text-slate-600">Sementara memimpin:</span>
                <span className="font-medium text-slate-900">
                  Paslon {leading.number} · {leading.name}
                </span>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Perolehan Suara Tahap Aktif
            </h2>
            {displayCandidates.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Belum ada kandidat pada tahap aktif.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {displayCandidates.map((candidate) => {
                  const percent =
                    totalVotes > 0
                      ? (candidate.voteCount / totalVotes) * 100
                      : 0;

                  return (
                    <div key={candidate.id}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-900">
                          No. {candidate.number} · {candidate.name}
                        </span>
                        <span className="shrink-0 text-slate-500">
                          {candidate.voteCount} ({percent.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <StageManager
          stages={stageData.stages}
          configs={stageData.configs}
          candidates={stageData.candidates}
          voters={stageData.voters}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              href: "/admin/voters",
              label: "Kelola Pemilih",
              description: "Import atau tambah data pemilih.",
            },
            {
              href: "/admin/candidates",
              label: "Data Kandidat",
              description: "Tambah paslon, foto, visi, dan misi.",
            },
            {
              href: "/admin/results",
              label: "Hasil Suara",
              description: "Rekap suara dan partisipasi.",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:bg-blue-50/30"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-900">
                  {item.label}
                </p>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
              </div>
              <p className="mt-1 text-xs text-slate-500">{item.description}</p>
            </Link>
          ))}
        </div>

        <StageAuditLog logs={stageData.auditLogs} />
      </div>
    </AdminShell>
  );
}
