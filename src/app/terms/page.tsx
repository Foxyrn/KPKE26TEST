import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import Background from "@/components/Background";
import MaintenancePage from "@/components/MaintenancePage";
import PageStatusGuard from "@/components/PageStatusGuard";
import { getPageStatus } from "@/lib/settings";

export const metadata = {
  title: "Syarat dan Ketentuan",
};

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const status = await getPageStatus("terms");
  if (status === "hidden") notFound();
  if (status === "maintenance") {
    return <MaintenancePage title="Syarat dan Ketentuan" page="terms" />;
  }

  return (
    <main className="relative isolate flex flex-1 justify-center overflow-hidden bg-primary px-4 py-10 text-white sm:px-6 sm:py-14">
      <Background />
      <PageStatusGuard page="terms" />

      <article className="relative z-10 w-full max-w-3xl rounded-3xl border border-white/15 bg-slate-950/70 p-6 shadow-2xl backdrop-blur-md sm:p-10">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              Syarat dan Ketentuan
            </h1>
            <p className="text-xs text-blue-100/60">
              KPK 2026 · Diperbarui 9 Desember 2026
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-blue-100/80 sm:text-[15px]">
          <p>
            Dengan menggunakan situs dan masuk sebagai pemilih, Anda menyetujui
            syarat dan ketentuan pemilihan Ketua Himpunan Mahasiswa Elektro
            Universitas Jember 2026.
          </p>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Penyelenggara
            </h2>
            <p className="mt-2">
              Pemilihan diselenggarakan oleh Komisi Pemilihan Ketua Himpunan
              (KPK) 2026 Himpunan Mahasiswa Elektro Universitas Jember.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Kelayakan pemilih
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                Hanya pemilih yang NIM-nya terdaftar pada daftar pemilih yang
                berhak memberikan suara.
              </li>
              <li>Satu NIM hanya berhak atas satu suara.</li>
              <li>
                Gunakan akun kampus <strong>@mail.unej.ac.id</strong> untuk
                login Google, atau NIM dan password dari panitia.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Keamanan akun
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Jaga kerahasiaan password dan token suara Anda.</li>
              <li>
                Akun dapat terkunci pada perangkat tertentu untuk mencegah
                penyalahgunaan.
              </li>
              <li>
                Satu akun Telegram hanya boleh terhubung dengan satu NIM, dan
                token suara hanya dapat dipakai satu kali.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Larangan
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Membuat atau menggunakan lebih dari satu akun pemilih.</li>
              <li>
                Menggunakan jasa pihak lain (joki), bot, atau otomasi untuk
                memberikan suara.
              </li>
              <li>
                Memanipulasi sistem, menyebarkan token, atau mengganggu jalannya
                pemilihan.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Suara bersifat final
            </h2>
            <p className="mt-2">
              Setelah suara disahkan, pilihan tidak dapat diubah. Pastikan Anda
              memilih dengan teliti.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Data pribadi
            </h2>
            <p className="mt-2">
              Penggunaan data diatur dalam{" "}
              <Link
                href="/privacy"
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                Kebijakan Privasi
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Sanksi
            </h2>
            <p className="mt-2">
              Pelanggaran dapat mengakibatkan pembatalan suara, pencabutan akses,
              dan pelaporan kepada pihak kampus sesuai ketentuan yang berlaku.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Batasan tanggung jawab
            </h2>
            <p className="mt-2">
              Panitia berupaya menjaga layanan tetap aman dan tersedia, namun
              tidak menjamin layanan bebas gangguan. Keputusan panitia terkait
              pemilihan bersifat final.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Perubahan ketentuan
            </h2>
            <p className="mt-2">
              Ketentuan dapat diperbarui sewaktu-waktu. Versi terbaru selalu
              tersedia di halaman ini.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-primary transition hover:bg-yellow-300"
          >
            Kembali ke Login
          </Link>
          <Link
            href="/privacy"
            className="text-sm font-semibold text-blue-100/70 underline-offset-4 transition hover:text-accent hover:underline"
          >
            Baca Kebijakan Privasi
          </Link>
        </div>
      </article>
    </main>
  );
}
