import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CloudflareSwitch from "@/components/admin/CloudflareSwitch";
import PageStatusControl from "@/components/admin/PageStatusControl";
import { getAdminSession } from "@/lib/admin-session";
import {
  getCloudflareEnabled,
  getPageStatus,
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

  const cloudflare = await getCloudflareEnabled();
  const statuses = await Promise.all(
    PAGES.map((page) => getPageStatus(page.key)),
  );

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Pengaturan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur keamanan login dan status halaman situs.
          </p>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Keamanan</h2>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-800">
                Cloudflare Turnstile
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                Jika aktif, halaman login memerlukan verifikasi captcha. Jika
                nonaktif, login dapat dilakukan tanpa captcha.
              </p>
            </div>
            <CloudflareSwitch initialEnabled={cloudflare} />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">
            Halaman Situs
          </h2>

          <div className="mt-4 space-y-4">
            {PAGES.map((page, index) => (
              <div
                key={page.key}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {page.label}
                  </p>
                  <p className="text-xs text-slate-500">{page.path}</p>
                </div>
                <PageStatusControl
                  page={page.key}
                  initialStatus={statuses[index]}
                />
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Sembunyikan (404) membuat halaman tidak dapat diakses. Maintenance
            menampilkan halaman perbaikan. Halaman yang butuh login (Bilik Suara
            &amp; Profil) hanya menampilkan maintenance untuk pengguna yang sudah
            login. Menyembunyikan halaman privacy dapat memengaruhi verifikasi
            Google OAuth.
          </p>
        </section>
      </div>
    </AdminShell>
  );
}
