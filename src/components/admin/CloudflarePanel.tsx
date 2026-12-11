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
import { getCloudflareOverview } from "@/lib/cloudflare";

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

function settingValue(value: string | null): string {
  if (!value) return "-";
  if (value === "on") return "Aktif";
  if (value === "off") return "Nonaktif";
  return value;
}

export default async function CloudflarePanel() {
  const cf = await getCloudflareOverview();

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

      <div className="grid gap-5 border-t border-slate-100 p-5 lg:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Zona
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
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
              <dt className="text-slate-500">Diperbarui</dt>
              <dd className="text-slate-700">{formatDate(cf.fetchedAt)}</dd>
            </div>
          </dl>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            SSL &amp; Pengaturan
          </h3>
          {cf.settings ? (
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">SSL mode</dt>
                <dd className="text-slate-700">{cf.settings.ssl ?? "-"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Always HTTPS</dt>
                <dd className="text-slate-700">
                  {settingValue(cf.settings.alwaysUseHttps)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">HTTP/3</dt>
                <dd className="text-slate-700">
                  {settingValue(cf.settings.http3)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Brotli</dt>
                <dd className="text-slate-700">
                  {settingValue(cf.settings.brotli)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Security level</dt>
                <dd className="text-slate-700">
                  {cf.settings.securityLevel ?? "-"}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Pengaturan SSL tidak tersedia dengan izin token saat ini.
            </p>
          )}
        </div>
      </div>

      {cf.dns && cf.dns.length > 0 && (
        <div className="border-t border-slate-100 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            DNS Records
          </h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Content</th>
                  <th className="px-3 py-2 font-medium">Proxy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cf.dns.map((record) => (
                  <tr key={`${record.type}-${record.name}-${record.content}`}>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {record.type}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{record.name}</td>
                    <td className="px-3 py-2 font-mono text-slate-500">
                      {record.content}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          record.proxied
                            ? "bg-orange-50 text-orange-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {record.proxied ? "Proxied" : "DNS only"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
          permissions: {zone.permissions.join(", ") || "-"}
        </span>
      </div>
    </section>
  );
}
