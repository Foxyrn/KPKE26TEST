import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CloudflareSwitch from "@/components/admin/CloudflareSwitch";
import PageStatusControl from "@/components/admin/PageStatusControl";
import { getAdminSession } from "@/lib/admin-session";
import { getCloudflareEnabled, getPageStatus } from "@/lib/settings";

export const metadata = {
  title: "Pengaturan",
};

export default async function AdminSettingsPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const [cloudflare, privacy, terms] = await Promise.all([
    getCloudflareEnabled(),
    getPageStatus("privacy"),
    getPageStatus("terms"),
  ]);

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Pengaturan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur keamanan login dan status halaman publik.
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
            Halaman Publik
          </h2>

          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Kebijakan Privasi
                </p>
                <p className="text-xs text-slate-500">/privacy</p>
              </div>
              <PageStatusControl page="privacy" initialStatus={privacy} />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Syarat &amp; Ketentuan
                </p>
                <p className="text-xs text-slate-500">/terms</p>
              </div>
              <PageStatusControl page="terms" initialStatus={terms} />
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Sembunyikan (404) membuat halaman tidak dapat diakses. Maintenance
            menampilkan halaman perbaikan. Catatan: menyembunyikan halaman
            privacy dapat memengaruhi verifikasi Google OAuth.
          </p>
        </section>
      </div>
    </AdminShell>
  );
}
