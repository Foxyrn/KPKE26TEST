import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import AnalysisPanel from "@/components/admin/AnalysisPanel";
import AnalysisToggle from "@/components/admin/AnalysisToggle";
import CloudflarePanel from "@/components/admin/CloudflarePanel";
import CloudflareSwitch from "@/components/admin/CloudflareSwitch";
import PageStatusControl from "@/components/admin/PageStatusControl";
import RateLimiterForm from "@/components/admin/RateLimiterForm";
import { getAdminSession } from "@/lib/admin-session";
import {
  getNetworkCache,
  getSystemCache,
  loadAnalysisCache,
  setNetworkCache,
  setSystemCache,
} from "@/lib/analysis-cache";
import { getRequestStats } from "@/lib/request-stats";
import { getSystemStats } from "@/lib/system-stats";
import {
  getAnalysisFlags,
  getCloudflareEnabled,
  getPageStatus,
  getRateLimitSettings,
  type PageKey,
} from "@/lib/settings";

const PAGES: { key: PageKey; label: string; path: string }[] = [
  { key: "landing", label: "Landing Page", path: "/" },
  { key: "login", label: "Halaman Login", path: "/login" },
  { key: "voting", label: "Bilik Suara", path: "/voting" },
  { key: "profile", label: "Profil Pemilih", path: "/profile" },
  { key: "privacy", label: "Kebijakan Privasi", path: "/privacy" },
  { key: "terms", label: "Syarat & Ketentuan", path: "/terms" },
];

export const metadata = {
  title: "Pengaturan",
};

export default async function AdminSettingsPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const [cloudflare, analysis, rateLimit, statuses] = await Promise.all([
    getCloudflareEnabled(),
    getAnalysisFlags(),
    getRateLimitSettings(),
    Promise.all(PAGES.map((page) => getPageStatus(page.key))),
  ]);

  await loadAnalysisCache();

  const cachedNetwork = getNetworkCache();
  const cachedSystem = getSystemCache();

  const [freshNetwork, freshSystem] = await Promise.all([
    analysis.network || !cachedNetwork
      ? getRequestStats()
      : Promise.resolve(null),
    analysis.system || !cachedSystem
      ? getSystemStats()
      : Promise.resolve(null),
  ]);

  if (freshNetwork) await setNetworkCache(freshNetwork);
  if (freshSystem) await setSystemCache(freshSystem);

  const networkCache = getNetworkCache();
  const systemCache = getSystemCache();

  return (
    <AdminShell>
      <div className="w-full max-w-6xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Pengaturan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur keamanan login, status halaman, dan pantau analisis situs.
          </p>
        </header>

        <CloudflarePanel enabled={analysis.cloudflare} />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-6">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Keamanan
                </h2>
              </div>
              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">
                    Cloudflare Turnstile
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Jika aktif, halaman login memerlukan verifikasi captcha.
                    Jika nonaktif, login dapat dilakukan tanpa captcha.
                  </p>
                </div>
                <div className="w-full sm:w-auto">
                  <CloudflareSwitch initialEnabled={cloudflare} />
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Analisis
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      Analisis Jaringan
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Statistik request dari log Nginx.
                    </p>
                  </div>
                  <div className="w-full sm:w-auto">
                    <AnalysisToggle
                      kind="network"
                      initialEnabled={analysis.network}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      Analisis Sistem
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Penggunaan CPU, RAM, dan disk server.
                    </p>
                  </div>
                  <div className="w-full sm:w-auto">
                    <AnalysisToggle
                      kind="system"
                      initialEnabled={analysis.system}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      Analisis Cloudflare
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Zona, HTTP requests, dan performa dari Cloudflare. Jika
                      nonaktif, data tidak diperbarui.
                    </p>
                  </div>
                  <div className="w-full sm:w-auto">
                    <AnalysisToggle
                      kind="cloudflare"
                      initialEnabled={analysis.cloudflare}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Rate Limiter
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Diterapkan di edge Cloudflare sebelum request mencapai server.
                </p>
              </div>
              <div className="px-5 py-4">
                <RateLimiterForm
                  initialEnabled={rateLimit.enabled}
                  initialPaths={rateLimit.paths}
                  initialThreshold={rateLimit.threshold}
                  period={rateLimit.period}
                  mitigationTimeout={rateLimit.mitigationTimeout}
                />
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Halaman Situs
                </h2>
              </div>

              <div className="divide-y divide-slate-100">
                {PAGES.map((page, index) => (
                  <div
                    key={page.key}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800">
                        {page.label}
                      </p>
                      <p className="text-xs text-slate-500">{page.path}</p>
                    </div>
                    <div className="w-full sm:w-auto">
                      <PageStatusControl
                        page={page.key}
                        initialStatus={statuses[index]}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <AnalysisPanel
            networkEnabled={analysis.network}
            systemEnabled={analysis.system}
            network={networkCache}
            system={systemCache}
          />
        </div>
      </div>
    </AdminShell>
  );
}
