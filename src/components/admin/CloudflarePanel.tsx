import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Cloud,
  Database,
  Globe2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getCloudflarePanelData } from "@/lib/cloudflare";
import BlockIpButton from "./BlockIpButton";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${
    units[index]
  }`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatJakarta(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatDuration(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)} s`;
  return `${Math.round(ms)} ms`;
}

function statusClass(status: number): string {
  if (status >= 500) return "bg-red-50 text-red-700";
  if (status >= 400) return "bg-amber-50 text-amber-700";
  if (status >= 300) return "bg-sky-50 text-sky-700";
  return "bg-emerald-50 text-emerald-700";
}

export default async function CloudflarePanel({
  enabled = true,
}: {
  enabled?: boolean;
}) {
  const cf = await getCloudflarePanelData(enabled);

  if (!cf.configured) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-semibold text-slate-900">Cloudflare</h2>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Belum dikonfigurasi. Tambahkan{" "}
          <code className="rounded bg-slate-100 px-1">CLOUDFLARE_API_TOKEN</code>{" "}
          dan{" "}
          <code className="rounded bg-slate-100 px-1">CLOUDFLARE_ZONE_ID</code>{" "}
          ke <code className="rounded bg-slate-100 px-1">.env</code> VPS.
        </p>
      </section>
    );
  }

  if (cf.error || !cf.zone) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-semibold text-slate-900">Cloudflare</h2>
        </div>
        <p className="mt-2 flex items-start gap-2 text-xs text-red-600">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {cf.error ?? "Gagal memuat data Cloudflare."}
        </p>
      </section>
    );
  }

  const zone = cf.zone;
  const analytics = cf.analytics;
  const blockedValues = new Set(
    (cf.blockedIps ?? []).map((rule) => rule.value),
  );

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-500">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Cloudflare
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  zone.status === "active"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {zone.status === "active" ? "Active" : zone.status}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {zone.name} · {zone.plan} · {zone.accountName}
            </p>
            {!enabled && (
              <p className="mt-1 text-[11px] text-amber-700">
                Analisis nonaktif — data terakhir tetap ditampilkan dan tidak
                diperbarui.
              </p>
            )}
          </div>
        </div>
        <a
          href={`https://dash.cloudflare.com/${zone.accountId}/${zone.name}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Buka Dashboard
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 p-5 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Activity className="h-3.5 w-3.5" /> Requests
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {analytics ? formatNumber(analytics.requests) : "-"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Database className="h-3.5 w-3.5" /> Bandwidth
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {analytics ? formatBytes(analytics.bytes) : "-"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Users className="h-3.5 w-3.5" /> Pengunjung
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {analytics ? formatNumber(analytics.uniques) : "-"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5" /> Threats
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {analytics ? formatNumber(analytics.threats) : "-"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Globe2 className="h-3.5 w-3.5" /> Page views
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {analytics ? formatNumber(analytics.pageViews) : "-"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Database className="h-3.5 w-3.5" /> Cached
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {analytics ? formatNumber(analytics.cachedRequests) : "-"}
          </p>
        </div>
      </div>

      {cf.traffic && (
        <div className="grid gap-5 border-t border-slate-100 p-5 lg:grid-cols-3">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Origin response time
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2 text-center">
                <p className="text-[10px] text-slate-500">p50</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {cf.traffic.performance
                    ? formatDuration(cf.traffic.performance.p50)
                    : "-"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2 text-center">
                <p className="text-[10px] text-slate-500">p95</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {cf.traffic.performance
                    ? formatDuration(cf.traffic.performance.p95)
                    : "-"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2 text-center">
                <p className="text-[10px] text-slate-500">p99</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {cf.traffic.performance
                    ? formatDuration(cf.traffic.performance.p99)
                    : "-"}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Requests by HTTP protocol
            </h3>
            <div className="mt-3 space-y-2">
              {cf.traffic.protocols.map((item) => {
                const total = cf.traffic!.protocols.reduce(
                  (sum, entry) => sum + entry.count,
                  0,
                );
                const percent = total > 0 ? (item.count / total) * 100 : 0;
                return (
                  <div key={item.protocol}>
                    <div className="flex justify-between text-[11px]">
                      <span className="font-mono text-slate-600">
                        {item.protocol}
                      </span>
                      <span className="text-slate-500">
                        {formatNumber(item.count)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-sky-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {cf.traffic.protocols.length === 0 && (
                <p className="text-xs text-slate-500">Belum ada data.</p>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Top paths by data transfer
            </h3>
            <div className="mt-3 space-y-1.5">
              {cf.traffic.topPaths.map((item) => (
                <div
                  key={item.path}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <span
                    className="truncate font-mono text-slate-600"
                    title={item.path}
                  >
                    {item.path}
                  </span>
                  <span className="shrink-0 text-slate-500">
                    {formatBytes(item.bytes)}
                  </span>
                </div>
              ))}
              {cf.traffic.topPaths.length === 0 && (
                <p className="text-xs text-slate-500">Belum ada data.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-slate-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            IP diblokir
          </h3>
          <span className="text-[10px] text-slate-400">
            {cf.blockedIps.length} aturan aktif di Cloudflare
          </span>
        </div>
        <div className="mt-3 space-y-2">
          {cf.blockedIps.length === 0 ? (
            <p className="text-xs text-slate-500">
              Tidak ada IP yang diblokir.
            </p>
          ) : (
            cf.blockedIps.map((rule) => (
              <div key={rule.id} className="flex items-center gap-3">
                <span
                  className="flex-1 truncate font-mono text-[11px] text-slate-700"
                  title={rule.value}
                >
                  {rule.value}
                </span>
                <span className="shrink-0 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
                  Diblokir
                </span>
                <BlockIpButton ip={rule.value} blocked />
              </div>
            ))
          )}
        </div>
      </div>

      {cf.traffic && cf.traffic.clientIps.length > 0 && (
        <div className="border-t border-slate-100 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Top client IPs
            </h3>
            <span className="text-[10px] text-slate-400">
              Blokir lewat Cloudflare IP Access Rules
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {cf.traffic.clientIps.map((item) => {
              const max = Math.max(
                1,
                ...cf.traffic!.clientIps.map((entry) => entry.count),
              );
              const isBlocked = blockedValues.has(item.ip);
              return (
                <div key={item.ip} className="flex items-center gap-3">
                  <span
                    className="w-40 shrink-0 truncate font-mono text-[11px] text-slate-700"
                    title={item.ip}
                  >
                    {item.ip}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-1.5 rounded-full bg-blue-500"
                      style={{
                        width: `${(item.count / max) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right text-[11px] text-slate-500">
                    {formatNumber(item.count)}
                  </span>
                  {isBlocked && (
                    <span className="shrink-0 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
                      Diblokir
                    </span>
                  )}
                  <BlockIpButton ip={item.ip} blocked={isBlocked} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-t border-slate-100 p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            HTTP requests · 1 jam terakhir
          </h3>
          {cf.traffic && (
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Mitigated {formatNumber(cf.traffic.mitigated)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                Served by Cloudflare {formatNumber(cf.traffic.servedByCloudflare)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                Served by Origin {formatNumber(cf.traffic.servedByOrigin)}
              </span>
            </div>
          )}
        </div>

        {cf.traffic ? (
          <>
            <div className="mt-4 flex h-32 items-end gap-[2px]">
              {cf.traffic.points.map((point) => {
                const max = Math.max(
                  1,
                  ...cf.traffic!.points.map((item) => item.total),
                );
                const height =
                  point.total > 0
                    ? Math.max((point.total / max) * 100, 4)
                    : 1;
                const origin =
                  point.total > 0
                    ? (point.servedByOrigin / point.total) * 100
                    : 0;
                const cloudflare =
                  point.total > 0
                    ? (point.servedByCloudflare / point.total) * 100
                    : 0;

                return (
                  <div
                    key={point.minute}
                    className="flex h-full flex-1 items-end"
                    title={`${formatTime(point.minute)} · ${point.total} requests`}
                  >
                    <div
                      className="flex w-full flex-col justify-end overflow-hidden rounded-t-sm"
                      style={{ height: `${height}%` }}
                    >
                      <div
                        className="w-full bg-sky-500"
                        style={{ height: `${origin}%` }}
                      />
                      <div
                        className="w-full bg-orange-400"
                        style={{ height: `${cloudflare}%` }}
                      />
                      <div
                        className="w-full bg-rose-500"
                        style={{
                          height: `${
                            point.total > 0
                              ? (point.mitigated / point.total) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>{formatTime(cf.traffic.since)}</span>
              <span>{formatTime(cf.traffic.until)}</span>
            </div>
          </>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            Data HTTP requests tidak tersedia dengan izin token saat ini.
          </p>
        )}
      </div>

      {cf.traffic && cf.traffic.recent.length > 0 && (
        <div className="border-t border-slate-100 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Recent requests
          </h3>
          <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Time (WIB)</th>
                  <th className="px-3 py-2 font-medium">Method</th>
                  <th className="px-3 py-2 font-medium">Host</th>
                  <th className="px-3 py-2 font-medium">Path</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cf.traffic.recent.map((request, index) => (
                  <tr
                    key={`${request.datetime}-${request.path}-${index}`}
                  >
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-slate-500">
                      {formatJakarta(request.datetime)}
                    </td>
                    <td className="px-3 py-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700">
                        {request.method}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {request.host}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-700">
                      {request.path}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${statusClass(
                          request.status,
                        )}`}
                      >
                        {request.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {formatNumber(request.count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="border-t border-slate-100 p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Zona
        </h3>
        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Zone ID</dt>
            <dd className="truncate font-mono text-slate-700" title={zone.id}>
              {zone.id}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Nameservers</dt>
            <dd className="truncate text-right text-slate-700">
              {zone.nameservers.join(", ") || "-"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Account</dt>
            <dd className="truncate text-right text-slate-700">
              {zone.accountName}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Development mode</dt>
            <dd className="text-slate-700">
              {zone.developmentMode ? "Aktif" : "Nonaktif"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Status</dt>
            <dd className="text-slate-700">{zone.status}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Diperbarui</dt>
            <dd className="text-slate-700">{formatDate(cf.fetchedAt)}</dd>
          </div>
        </dl>
      </div>

      {cf.warnings.length > 0 && (
        <div className="border-t border-amber-100 bg-amber-50 px-5 py-3">
          {cf.warnings.map((warning) => (
            <p
              key={warning}
              className="flex items-start gap-2 text-[11px] text-amber-800"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {warning}
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
        <span>
          Analytics: {analytics ? analytics.date : "tidak tersedia"} · Token
          permissions: {zone.permissions.join(", ") || "-"} ·{" "}
          {enabled ? "Auto-refresh 20 detik" : "Auto-refresh nonaktif"}
        </span>
      </div>
    </section>
  );
}
