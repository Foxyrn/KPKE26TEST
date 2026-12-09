import type { ResultsData } from "@/lib/admin-data";
import type { RequestStats } from "@/lib/request-stats";

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2.5 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default function AnalysisPanel({
  results,
  requests,
}: {
  results: ResultsData;
  requests: RequestStats | null;
}) {
  const percent = Math.min(100, Math.max(0, Number.parseFloat(results.participation) || 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;
  const maxHour = Math.max(1, ...(requests?.byHour.map((hour) => hour.count) ?? [1]));

  return (
    <aside className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Analisis</h2>
          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Ringkasan
          </span>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <svg viewBox="0 0 90 90" className="h-24 w-24 shrink-0">
            <circle
              cx="45"
              cy="45"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="10"
            />
            <circle
              cx="45"
              cy="45"
              r={radius}
              fill="none"
              stroke="#2563eb"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 45 45)"
            />
            <text
              x="45"
              y="45"
              textAnchor="middle"
              dominantBaseline="middle"
              style={{ fill: "#0f172a", fontSize: 13, fontWeight: 600 }}
            >
              {results.participation}
            </text>
          </svg>

          <div className="space-y-1 text-xs text-slate-600">
            <p>
              <span className="text-sm font-semibold text-slate-900">
                {results.totalVoted}
              </span>{" "}
              sudah memilih
            </p>
            <p>
              <span className="text-sm font-semibold text-slate-900">
                {results.totalNotVoted}
              </span>{" "}
              belum memilih
            </p>
            <p className="text-slate-400">dari {results.totalVoters} pemilih</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <StatBox label="Suara sah" value={results.totalVotes} />
          <StatBox label="Kandidat" value={results.candidates.length} />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Request</h2>
          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Nginx log
          </span>
        </div>

        {!requests ? (
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Statistik request tidak tersedia (log Nginx hanya terbaca di server).
          </p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <StatBox
                label="Total"
                value={`${requests.total}${requests.truncated ? "+" : ""}`}
              />
              <StatBox label="IP unik" value={requests.uniqueIps} />
              <StatBox label="2xx/3xx" value={requests.ok} />
              <StatBox label="4xx" value={requests.clientError} />
              <StatBox label="5xx" value={requests.serverError} />
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-slate-600">
                Request per jam
              </p>
              <div className="mt-2 flex h-20 items-end gap-1">
                {requests.byHour.map((hour) => (
                  <div
                    key={hour.key}
                    className="flex-1 rounded-t bg-blue-500"
                    style={{
                      height: `${Math.max(4, (hour.count / maxHour) * 100)}%`,
                    }}
                    title={`${hour.label} · ${hour.count}`}
                  />
                ))}
              </div>
              <div className="mt-1 flex gap-1">
                {requests.byHour.map((hour) => (
                  <span
                    key={hour.key}
                    className="flex-1 text-center text-[8px] text-slate-400"
                  >
                    {hour.label}
                  </span>
                ))}
              </div>
            </div>

            {requests.topPaths.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium text-slate-600">
                  Halaman teratas
                </p>
                <ul className="mt-1 space-y-1">
                  {requests.topPaths.map((item) => (
                    <li
                      key={item.path}
                      className="flex items-center justify-between gap-2 text-[11px] text-slate-500"
                    >
                      <span className="truncate font-mono">{item.path}</span>
                      <span className="shrink-0">{item.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Perolehan Suara
        </h2>
        <div className="mt-3 space-y-2">
          {results.candidates.map((candidate) => {
            const candidatePercent =
              results.totalVotes > 0
                ? (candidate.voteCount / results.totalVotes) * 100
                : 0;
            return (
              <div key={candidate.id}>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-slate-700">
                    No. {candidate.number} · {candidate.name}
                  </span>
                  <span className="shrink-0 text-slate-500">
                    {candidate.voteCount}
                  </span>
                </div>
                <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${candidatePercent}%` }}
                  />
                </div>
              </div>
            );
          })}
          {results.candidates.length === 0 && (
            <p className="text-xs text-slate-400">Belum ada kandidat.</p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Partisipasi Angkatan
        </h2>
        <div className="mt-3 space-y-1.5">
          {results.cohorts.map((cohort) => (
            <div
              key={cohort.year}
              className="flex items-center gap-2 text-[11px]"
            >
              <span className="w-10 text-slate-500">20{cohort.year}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: cohort.percent }}
                />
              </div>
              <span className="w-10 text-right text-slate-500">
                {cohort.percent}
              </span>
            </div>
          ))}
          {results.cohorts.length === 0 && (
            <p className="text-xs text-slate-400">Belum ada data.</p>
          )}
        </div>
      </section>
    </aside>
  );
}
