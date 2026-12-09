import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getResultsData } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = {
  title: "Hasil Suara",
};

export default async function AdminResultsPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const data = await getResultsData();
  const sync = data.totalVotes === data.totalVoted;

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            KPK 2026
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Hasil Suara
          </h1>
          <p className="mt-1 text-sm text-blue-100/60">
            Rekapitulasi perolehan suara dan partisipasi pemilih.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
              Suara Sah
            </p>
            <p className="mt-2 text-3xl font-black text-white">
              {data.totalVotes}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
              Partisipasi
            </p>
            <p className="mt-2 text-3xl font-black text-white">
              {data.totalVoted}
              <span className="text-base font-semibold text-blue-100/50">
                {" "}
                / {data.totalVoters}
              </span>
            </p>
            <p className="text-xs text-blue-100/50">{data.participation}</p>
          </div>
          <div
            className={`rounded-2xl border p-5 ${
              sync
                ? "border-emerald-400/30 bg-emerald-500/10"
                : "border-red-400/30 bg-red-500/10"
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
              Status Data
            </p>
            <p
              className={`mt-2 text-xl font-black ${
                sync ? "text-emerald-300" : "text-red-300"
              }`}
            >
              {sync ? "Sinkron" : "Selisih"}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-lg font-bold">Perolehan Suara Kandidat</h2>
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

          <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
            <div className="border-b border-white/10 px-5 py-4">
              <h2 className="text-lg font-bold">Partisipasi Angkatan</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-[#06152d] text-xs uppercase tracking-wider text-blue-100/60">
                  <tr>
                    <th className="p-3 pl-5 font-semibold">Angkatan</th>
                    <th className="p-3 font-semibold">Partisipasi</th>
                    <th className="p-3 text-center font-semibold">Sudah</th>
                    <th className="p-3 text-center font-semibold">Belum</th>
                    <th className="p-3 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data.cohorts.map((cohort) => (
                    <tr key={cohort.year} className="hover:bg-white/5">
                      <td className="p-3 pl-5 font-bold text-white">
                        20{cohort.year}
                      </td>
                      <td className="p-3 text-blue-100/70">{cohort.percent}</td>
                      <td className="p-3 text-center font-bold text-emerald-300">
                        {cohort.voted}
                      </td>
                      <td className="p-3 text-center font-bold text-amber-300">
                        {cohort.notVoted}
                      </td>
                      <td className="p-3 text-right font-bold text-white">
                        {cohort.total}
                      </td>
                    </tr>
                  ))}
                  {data.cohorts.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-blue-100/50"
                      >
                        Belum ada data pemilih.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
