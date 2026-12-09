import Link from "next/link";
import Image from "next/image";
import Background from "@/components/Background";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-primary px-8 py-16 text-center text-white sm:px-6">
      <Background />
      <div className="relative z-10 w-full max-w-2xl">
        <Image
          src="/images/hme.png"
          width={96}
          height={61}
          alt="Logo Himpunan Mahasiswa Elektro"
          className="mx-auto mb-3 h-12 w-auto object-contain"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent sm:text-sm">
          Komisi Pemilihan Ketua Himpunan Mahasiswa Elektro
        </p>
        <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-6xl">
          <span className="text-accent">404</span>
          <span className="mx-2 font-normal text-white/70 sm:mx-3">|</span>
          KPK <span className="text-accent">2026</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-blue-100/85 sm:text-base">
          Maaf, halaman yang Anda cari mungkin telah dipindahkan, dihapus, atau
          tidak tersedia. Pastikan kembali URL yang Anda masukkan Benar.
        </p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-bold text-primary shadow-lg transition hover:bg-yellow-300 sm:text-base"
          >
            Landing Page
          </Link>
        </div>
      </div>
    </main>
  );
}
