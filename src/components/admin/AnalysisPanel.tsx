import type { CachedAnalysis } from "@/lib/analysis-cache";
import type { RequestHour, RequestStats } from "@/lib/request-stats";
import type { SystemStats } from "@/lib/system-stats";
import LiveRefresh from "@/components/admin/LiveRefresh";

const HOUR_WINDOW = 24;

function toHourWindow(hours: RequestHour[]): (RequestHour | null)[] {
  const recent = hours.slice(-HOUR_WINDOW);
  const empty = Math.max(0, HOUR_WINDOW - recent.length);
  return [
    ...Array.from({ length: empty }, () => null),
    ...recent,
  ];
}

function formatBytes(bytes: number): string {
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / 1024 ** 2;
  return `${mb.toFixed(0)} MB`;
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  if (days > 0) return `${days} hari ${hours} jam`;
  return `${hours} jam`;
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      {active ? "Aktif" : "Nonaktif"}
    </span>
  );
}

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

function UsageRow({
  label,
  value,
  percent,
  barClass,
}: {
  label: string;
  value: string;
  percent: number;
  barClass: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="text-slate-500">{value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${barClass}`}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}

export default function AnalysisPanel({
  networkEnabled,
  systemEnabled,
  network,
  system,
}: {
  networkEnabled: boolean;
  systemEnabled: boolean;
  network: CachedAnalysis<RequestStats> | null;
  system: CachedAnalysis<SystemStats> | null;
}) {
  const requests = network?.data ?? null;
  const systemData = system?.data ?? null;
  const hourWindow = toHourWindow(requests?.byHour ?? []);
  const maxHour = Math.max(1, ...hourWindow.map((hour) => hour?.count ?? 0));
  const realHours = hourWindow.filter((hour): hour is RequestHour => !!hour);
  const labelEvery = Math.max(1, Math.ceil(realHours.length / 6));
  const labelKeys = new Set(
    realHours
      .filter(
        (_, index) =>
          index % labelEvery === 0 || index === realHours.length - 1,
      )
      .map((hour) => hour.key),
  );
  const anyEnabled = networkEnabled || systemEnabled;

  return (
    <aside className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Analisis</h2>
          {anyEnabled ? (
            <LiveRefresh intervalMs={20_000} />
          ) : (
            <StatusBadge active={false} />
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Statistik jaringan dan sumber daya server.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Sistem</h2>
          <StatusBadge active={systemEnabled} />
        </div>

        {!systemData ? (
          <p className="mt-3 text-xs text-slate-500">Belum ada data.</p>
        ) : (
          <div className="mt-3 space-y-3">
            <UsageRow
              label="CPU"
              value={`${systemData.cpuUsage.toFixed(0)}% · load ${systemData.load1.toFixed(
                2,
              )} · ${systemData.cpuCores} core`}
              percent={systemData.cpuUsage}
              barClass="bg-blue-600"
            />
            <UsageRow
              label="RAM"
              value={`${formatBytes(systemData.memUsed)} / ${formatBytes(
                systemData.memTotal,
              )} (${systemData.memPercent.toFixed(0)}%)`}
              percent={systemData.memPercent}
              barClass="bg-amber-500"
            />
            <UsageRow
              label="Disk"
              value={`${formatBytes(systemData.diskUsed)} / ${formatBytes(
                systemData.diskTotal,
              )} (${systemData.diskPercent.toFixed(0)}%)`}
              percent={systemData.diskPercent}
              barClass="bg-emerald-500"
            />
            <p className="text-[10px] leading-relaxed text-slate-400">
              CPU diukur dari sampling 200 ms. Uptime {formatUptime(systemData.uptime)}.
            </p>
            {system && (
              <p className="text-[10px] text-slate-400">
                Update terakhir: {formatTimestamp(system.at)}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Jaringan</h2>
          <StatusBadge active={networkEnabled} />
        </div>

        {!requests ? (
          <p className="mt-3 text-xs text-slate-500">Belum ada data.</p>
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
              <div className="mt-2 flex h-24 items-end gap-1">
                {hourWindow.map((hour, index) => (
                  <div
                    key={hour?.key ?? `empty-${index}`}
                    className="flex h-full min-w-0 flex-1 items-end"
                  >
                    {hour && (
                      <div
                        className={`w-full rounded-t-sm ${
                          hour.count > 0 ? "bg-blue-500" : "bg-slate-200"
                        }`}
                        style={{
                          height: `${Math.max(
                            3,
                            Math.round((hour.count / maxHour) * 96),
                          )}px`,
                        }}
                        title={`${hour.label} · ${hour.count}`}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="relative mt-1 h-3">
                {hourWindow.map((hour, index) => {
                  if (!hour || !labelKeys.has(hour.key)) return null;
                  const position = ((index + 0.5) / HOUR_WINDOW) * 100;
                  return (
                    <span
                      key={hour.key}
                      className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[8px] text-slate-400"
                      style={{
                        left: `${Math.min(97, Math.max(3, position))}%`,
                      }}
                    >
                      {hour.label}
                    </span>
                  );
                })}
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

            {network && (
              <p className="mt-3 text-[10px] text-slate-400">
                Update terakhir: {formatTimestamp(network.at)}
              </p>
            )}
          </>
        )}
      </section>
    </aside>
  );
}
