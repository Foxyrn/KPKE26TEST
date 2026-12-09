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
          <h1 className="text-2xl font-semibold text-slate-900">
            Hasil Suara
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Rekapitulasi perolehan suara dan partisipasi pemilih.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Suara Sah
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {data.totalVotes}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Partisipasi
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {data.totalVoted}
              <span className="text-base font-normal text-slate-400">
                {" "}
                / {data.totalVoters}
              </span>
            </p>
            <p className="text-xs text-slate-500">{data.participation}</p>
          </div>
          <div
            className={`rounded-xl border p-5 shadow-sm ${
              sync
                ? "border-emerald-200 bg-emerald-50"
                : "border-red-200 bg-red-50"
            }`}
          >
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Status Data
            </p>
            <p
              className={`mt-2 text-lg font-semibold ${
                sync ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {sync ? "Sinkron" : "Selisih"}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Perolehan Suara Kandidat
            </h2>
            {data.candidates.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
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

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Partisipasi Angkatan
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Angkatan</th>
                    <th className="px-3 py-3 font-medium">Partisipasi</th>
                    <th className="px-3 py-3 text-center font-medium">
                      Sudah
                    </th>
                    <th className="px-3 py-3 text-center font-medium">
                      Belum
                    </th>
                    <th className="px-3 py-3 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.cohorts.map((cohort) => (
                    <tr key={cohort.year} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        20{cohort.year}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {cohort.percent}
                      </td>
                      <td className="px-3 py-3 text-center font-medium text-emerald-600">
                        {cohort.voted}
                      </td>
                      <td className="px-3 py-3 text-center font-medium text-amber-600">
                        {cohort.notVoted}
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-slate-900">
                        {cohort.total}
                      </td>
                    </tr>
                  ))}
                  {data.cohorts.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-sm text-slate-500"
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
