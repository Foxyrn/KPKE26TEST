import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ResultsPdfButtons from "@/components/admin/ResultsPdfButtons";
import ParticipantResultFilter from "@/components/admin/ParticipantResultFilter";
import { getAdminSession } from "@/lib/admin-session";
import { formatSchedule } from "@/lib/format";
import {
  getDetailedActiveStageResults,
  getDetailedStageResults,
  getStageSummaries,
} from "@/lib/stage-data";

export const metadata = {
  title: "Hasil Suara",
};

export default async function AdminResultsPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const active = await getDetailedActiveStageResults();
  const stages = await getStageSummaries();
  const archivedStages = stages.filter(
    (stage) => stage.status === "ended" || stage.status === "paused",
  );
  const archivedResults = await Promise.all(
    archivedStages.map(async (stage) => ({
      stage,
      data: await getDetailedStageResults(stage.id),
    })),
  );

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              Hasil Suara
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Rekapitulasi tahap voting dan daftar peserta pemilih.
            </p>
          </div>
          {active && <ResultsPdfButtons data={active} />}
        </header>

        {active ? (
          <details
            open
            name="stage-result-panel"
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-slate-900">
                  {active.stage.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Mulai:{" "}
                  {formatSchedule(
                    active.stage.startedAt ??
                      active.stage.scheduledStart ??
                      "",
                  )}
                  {active.stage.endedAt || active.stage.scheduledEnd
                    ? ` · Berakhir: ${formatSchedule(
                        active.stage.endedAt ??
                          active.stage.scheduledEnd ??
                          "",
                      )}`
                    : ""}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                Tahap Aktif
              </span>
            </summary>

            <div className="space-y-6 border-t border-slate-200 p-5">

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Suara Sah
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {active.totalVotes}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {active.eligibleVoters > 0
                    ? `${((active.totalVotes / active.eligibleVoters) * 100).toFixed(1)}% dari total pemilih`
                    : "0.0% dari total pemilih"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sudah Memilih
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {active.votedVoters}
                </p>
                <p className="text-xs text-slate-500">
                  {active.eligibleVoters > 0
                    ? `${((active.votedVoters / active.eligibleVoters) * 100).toFixed(1)}% dari total pemilih`
                    : "0.0% dari total pemilih"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Belum Memilih
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {active.eligibleVoters - active.votedVoters}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {active.eligibleVoters > 0
                    ? `${(((active.eligibleVoters - active.votedVoters) / active.eligibleVoters) * 100).toFixed(1)}% dari total pemilih`
                    : "0.0% dari total pemilih"}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Perolehan Suara Kandidat
                </h2>
                {active.candidates.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    Belum ada kandidat.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {active.candidates.map((candidate) => {
                      const percent =
                        active.totalVotes > 0
                          ? (candidate.total / active.totalVotes) * 100
                          : 0;
                      return (
                        <div key={candidate.id}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                            <span className="font-medium text-slate-900">
                              No. {candidate.number} · {candidate.name}
                            </span>
                            <span className="shrink-0 text-slate-500">
                              {candidate.total} ({percent.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {active.cohorts.map((cohort) => (
                              <span
                                key={cohort.year}
                                className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-600"
                              >
                                20{cohort.year}:{" "}
                                {candidate.cohorts[cohort.year] ?? 0}
                              </span>
                            ))}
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
                        <th className="px-5 py-3">Angkatan</th>
                        <th className="px-3 py-3">Partisipasi</th>
                        <th className="px-3 py-3 text-center">Sudah</th>
                        <th className="px-3 py-3 text-center">Belum</th>
                        <th className="px-3 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {active.cohorts.map((cohort) => (
                        <tr key={cohort.year}>
                          <td className="px-5 py-3 font-medium text-slate-900">
                            20{cohort.year}
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {cohort.percent.toFixed(1)}%
                          </td>
                          <td className="px-3 py-3 text-center text-emerald-600">
                            {cohort.voted}
                          </td>
                          <td className="px-3 py-3 text-center text-amber-600">
                            {cohort.notVoted}
                          </td>
                          <td className="px-3 py-3 text-right text-slate-900">
                            {cohort.total}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Data Lengkap Peserta
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Pilihan kandidat dirahasiakan.
                </p>
              </div>
              <ParticipantResultFilter
                participants={active.participants}
                renderRows={(filteredParticipants) => (
                  <div className="space-y-6">
                    {[...new Set(filteredParticipants.map((participant) => participant.cohort))]
                      .sort((a, b) => a.localeCompare(b))
                      .map((cohort) => {
                        const participants = filteredParticipants.filter(
                          (participant) => participant.cohort === cohort,
                        );
                        const summary = active.cohorts.find(
                          (item) => item.year === cohort,
                        );
                        return (
                          <div key={cohort}>
                            <div className="mb-2 flex items-center justify-between">
                              <h3 className="text-sm font-semibold text-slate-900">
                                Angkatan 20{cohort}
                              </h3>
                              {summary && (
                                <span className="text-xs text-slate-500">
                                  {summary.voted} sudah · {summary.notVoted} belum
                                </span>
                              )}
                            </div>
                            <div className="max-h-96 overflow-auto rounded-lg border border-slate-200">
                              <table className="w-full min-w-[760px] text-left text-xs">
                                <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500">
                                  <tr>
                                    <th className="px-3 py-2">NIM</th>
                                    <th className="px-3 py-2">Nama</th>
                                    <th className="px-3 py-2">Status</th>
                                    <th className="px-3 py-2">Waktu Voting</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {participants.map((participant) => (
                                    <tr key={participant.nim}>
                                      <td className="px-3 py-2 font-mono text-slate-600">
                                        {participant.nim}
                                      </td>
                                      <td className="px-3 py-2 text-slate-800">
                                        {participant.name}
                                      </td>
                                      <td
                                        className={`px-3 py-2 font-medium ${
                                          participant.hasVoted
                                            ? "text-emerald-600"
                                            : "text-amber-600"
                                        }`}
                                      >
                                        {participant.hasVoted ? "Sudah" : "Belum"}
                                      </td>
                                      <td className="px-3 py-2 text-slate-600">
                                        {participant.votedAt
                                          ? formatSchedule(participant.votedAt)
                                          : "-"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              />
            </section>
            </div>
          </details>
        ) : (
          <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-700">
              Belum ada tahap voting aktif.
            </p>
          </section>
        )}

        {archivedResults.length > 0 && (
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Hasil Tahap yang Sudah Selesai atau Dijeda
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Buka satu tahap untuk melihat hasil lengkapnya.
              </p>
            </div>

            {archivedResults.map(({ stage, data: archived }) => (
              <details
                key={stage.id}
                name="stage-result-panel"
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {stage.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {stage.startedAt
                        ? `Mulai ${formatSchedule(stage.startedAt)}`
                        : "Belum dimulai"}
                      {stage.endedAt
                        ? ` · Selesai ${formatSchedule(stage.endedAt)}`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {stage.status === "ended" ? "Selesai" : "Dijeda"}
                  </span>
                </summary>

                {archived ? (
                  <div className="space-y-5 border-t border-slate-200 p-5">
                    <div className="flex justify-end">
                      <ResultsPdfButtons data={archived} compact />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-slate-200 p-4">
                        <p className="text-xs text-slate-500">Sudah memilih</p>
                        <p className="mt-1 text-xl font-semibold text-slate-900">
                          {archived.votedVoters}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {archived.eligibleVoters > 0
                            ? `${((archived.votedVoters / archived.eligibleVoters) * 100).toFixed(1)}% dari total pemilih`
                            : "0.0% dari total pemilih"}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-4">
                        <p className="text-xs text-slate-500">Belum memilih</p>
                        <p className="mt-1 text-xl font-semibold text-slate-900">
                          {archived.eligibleVoters - archived.votedVoters}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {archived.eligibleVoters > 0
                            ? `${(((archived.eligibleVoters - archived.votedVoters) / archived.eligibleVoters) * 100).toFixed(1)}% dari total pemilih`
                            : "0.0% dari total pemilih"}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-4">
                        <p className="text-xs text-slate-500">Total pemilih</p>
                        <p className="mt-1 text-xl font-semibold text-slate-900">
                          {archived.eligibleVoters}
                        </p>
                      </div>
                    </div>

                    <section>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Perolehan Suara Kandidat
                      </h3>
                      <div className="mt-3 space-y-2">
                        {archived.candidates.map((candidate) => (
                          <div
                            key={candidate.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          >
                            <span className="font-medium text-slate-800">
                              No. {candidate.number} · {candidate.name}
                            </span>
                            <span className="shrink-0 text-slate-600">
                              {candidate.total} suara
                              {" · "}
                              {archived.totalVotes > 0
                                ? `${((candidate.total / archived.totalVotes) * 100).toFixed(1)}%`
                                : "0.0%"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Data Lengkap Peserta
                      </h3>
                      <div className="mt-3 space-y-5">
                        {archived.cohorts.map((cohort) => {
                          const participants = archived.participants.filter(
                            (participant) => participant.cohort === cohort.year,
                          );
                          return (
                            <div key={cohort.year}>
                              <div className="mb-2 flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-slate-900">
                                  Angkatan 20{cohort.year}
                                </h4>
                                <span className="text-xs text-slate-500">
                                  {cohort.voted} sudah · {cohort.notVoted} belum
                                </span>
                              </div>
                              <div className="max-h-96 overflow-auto rounded-lg border border-slate-200">
                                <table className="w-full min-w-[700px] text-left text-xs">
                                  <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500">
                                    <tr>
                                      <th className="px-3 py-2">NIM</th>
                                      <th className="px-3 py-2">Nama</th>
                                      <th className="px-3 py-2">Status</th>
                                      <th className="px-3 py-2">Waktu Voting</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {participants.map((participant) => (
                                      <tr key={participant.nim}>
                                        <td className="px-3 py-2 font-mono">
                                          {participant.nim}
                                        </td>
                                        <td className="px-3 py-2">
                                          {participant.name}
                                        </td>
                                        <td
                                          className={`px-3 py-2 font-medium ${
                                            participant.hasVoted
                                              ? "text-emerald-600"
                                              : "text-amber-600"
                                          }`}
                                        >
                                          {participant.hasVoted ? "Sudah" : "Belum"}
                                        </td>
                                        <td className="px-3 py-2">
                                          {participant.votedAt
                                            ? formatSchedule(participant.votedAt)
                                            : "-"}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>
                ) : (
                  <p className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
                    Data hasil tahap ini belum tersedia.
                  </p>
                )}
              </details>
            ))}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
