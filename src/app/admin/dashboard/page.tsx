import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Trophy,
  Users,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { getAdminOverview } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";
import { formatSchedule } from "@/lib/format";

export const metadata = {
  title: "Dashboard Admin",
};

export default async function AdminDashboardPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const data = await getAdminOverview();
  const isOpen = data.voting.status === "open";
  const leading = [...data.candidates].sort(
    (a, b) => b.voteCount - a.voteCount,
  )[0];

  const stats = [
    {
      label: "Total Pemilih",
      value: data.totalVoters,
      icon: Users,
      tone: "text-blue-200",
    },
    {
      label: "Sudah Memilih",
      value: data.totalVoted,
      icon: CheckCircle2,
      tone: "text-emerald-300",
    },
    {
      label: "Belum Memilih",
      value: data.totalNotVoted,
      icon: Clock,
      tone: "text-amber-300",
    },
    {
      label: "Partisipasi",
      value: data.participation,
      icon: BarChart3,
      tone: "text-accent",
    },
  ];

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            KPK 2026
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Dashboard Admin
          </h1>
          <p className="mt-1 text-sm text-blue-100/60">
            Ringkasan pemilihan Ketua Himpunan Mahasiswa Elektro.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-white/5 p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                  {stat.label}
                </p>
                <stat.icon className={`h-5 w-5 ${stat.tone}`} />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Status Voting</h2>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  isOpen
                    ? "bg-emerald-500/20 text-emerald-100"
                    : "bg-red-500/20 text-red-100"
                }`}
              >
                {isOpen ? "Dibuka" : "Ditutup"}
              </span>
            </div>

            <p className="mt-3 text-sm text-blue-100/70">
              {data.voting.start && data.voting.end
                ? `${formatSchedule(data.voting.start)} – ${formatSchedule(
                    data.voting.end,
                  )}`
                : "Jadwal belum diatur."}
            </p>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#06152d] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                Perolehan suara sah
              </p>
              <p className="mt-1 text-2xl font-black">{data.totalVotes}</p>
            </div>

            {leading && data.totalVotes > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-accent/20 bg-accent/10 p-3 text-sm">
                <Trophy className="h-4 w-4 shrink-0 text-accent" />
                <span className="text-blue-100/80">Sementara memimpin:</span>
                <span className="font-bold text-white">
                  Paslon {leading.number} · {leading.name}
                </span>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-lg font-bold">Perolehan Suara</h2>
            {data.candidates.length === 0 ? (
              <p className="mt-4 text-sm text-blue-100/60">
                Belum ada kandidat.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {data.candidates.map((candidate) => {
                  const percent =
                    data.totalVotes > 0
                      ? (candidate.voteCount / data.totalVotes) * 100
                      : 0;

                  return (
                    <div key={candidate.id}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-white">
                          No. {candidate.number} · {candidate.name}
                        </span>
                        <span className="shrink-0 text-blue-100/60">
                          {candidate.voteCount} ({percent.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-accent"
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

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              href: "/admin/voters",
              label: "Kelola Pemilih",
              description: "Lihat daftar dan status pemilih.",
            },
            {
              href: "/admin/candidates",
              label: "Data Kandidat",
              description: "Lihat pasangan calon.",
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
              className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-accent/40 hover:bg-white/10"
            >
              <div className="flex items-center justify-between">
                <p className="font-bold text-white">{item.label}</p>
                <ArrowRight className="h-4 w-4 text-accent transition group-hover:translate-x-1" />
              </div>
              <p className="mt-1 text-xs text-blue-100/60">
                {item.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
