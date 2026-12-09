import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import Background from "@/components/Background";
import MaintenancePage from "@/components/MaintenancePage";
import PageStatusGuard from "@/components/PageStatusGuard";
import { getPageStatus } from "@/lib/settings";

export const metadata = {
  title: "Kebijakan Privasi",
};

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const status = await getPageStatus("privacy");
  if (status === "hidden") notFound();
  if (status === "maintenance") {
    return <MaintenancePage title="Kebijakan Privasi" page="privacy" />;
  }

  return (
    <main className="relative isolate flex flex-1 justify-center overflow-hidden bg-primary px-4 py-10 text-white sm:px-6 sm:py-14">
      <Background />
      <PageStatusGuard page="privacy" />

      <article className="relative z-10 w-full max-w-3xl rounded-3xl border border-white/15 bg-slate-950/70 p-6 shadow-2xl backdrop-blur-md sm:p-10">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              Kebijakan Privasi
            </h1>
            <p className="text-xs text-blue-100/60">
              KPK 2026 · Diperbarui 9 Desember 2026
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-blue-100/80 sm:text-[15px]">
          <p>
            Kebijakan ini menjelaskan bagaimana Komisi Pemilihan Ketua Himpunan
            Mahasiswa Elektro (KPK) 2026 mengumpulkan, menggunakan, dan
            melindungi data pemilih pada situs KPK 2026.
          </p>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Data yang kami kumpulkan
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Nama, NIM, dan alamat email kampus dari akun Google.</li>
              <li>
                Sidik perangkat (device fingerprint) untuk mencegah
                penyalahgunaan akun.
              </li>
              <li>
                ID Telegram (jika mengambil token suara melalui bot Telegram).
              </li>
              <li>
                Status memilih, waktu aktivitas, dan pilihan suara untuk
                penghitungan hasil.
              </li>
              <li>
                Data teknis seperti cookie sesi dan alamat IP untuk keamanan dan
                verifikasi captcha.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Penggunaan data
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Memverifikasi hak pilih dan mencegah duplikasi suara.</li>
              <li>Menyimpan serta menghitung suara secara sah.</li>
              <li>
                Menyusun statistik partisipasi dalam bentuk agregat, bukan
                menampilkan identitas pemilih.
              </li>
              <li>Menjaga keamanan layanan dan menegakkan aturan pemilihan.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Pembagian data
            </h2>
            <p className="mt-2">
              Data hanya diakses oleh panitia KPK 2026 yang berwenang. Kami
              menggunakan layanan pihak ketiga untuk menjalankan situs, seperti
              Supabase (basis data), Google (login), Cloudflare Turnstile
              (captcha), dan Telegram (token suara). Data tidak dijual atau
              diperdagangkan.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Penyimpanan dan keamanan
            </h2>
            <p className="mt-2">
              Password disimpan dalam bentuk hash, sesi menggunakan cookie
              httpOnly, dan akses data dibatasi. Data disimpan selama proses
              pemilihan dan diarsipkan atau dihapus setelahnya sesuai kebutuhan
              penyelenggaraan.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Hak Anda
            </h2>
            <p className="mt-2">
              Anda dapat meminta akses atau koreksi data melalui panitia. Menarik
              persetujuan atas data yang diperlukan dapat menyebabkan Anda tidak
              dapat menggunakan hak suara.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Kontak
            </h2>
            <p className="mt-2">
              Pertanyaan mengenai privasi dapat disampaikan kepada panitia KPK
              2026, Himpunan Mahasiswa Elektro, Universitas Jember melalui kanal
              resmi HME.
            </p>
          </section>

          <p className="text-xs text-blue-100/55">
            Kebijakan ini dapat diperbarui sewaktu-waktu. Versi terbaru selalu
            tersedia di halaman ini.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-primary transition hover:bg-yellow-300"
          >
            Kembali ke Login
          </Link>
          <Link
            href="/terms"
            className="text-sm font-semibold text-blue-100/70 underline-offset-4 transition hover:text-accent hover:underline"
          >
            Baca Syarat &amp; Ketentuan
          </Link>
        </div>
      </article>
    </main>
  );
}
