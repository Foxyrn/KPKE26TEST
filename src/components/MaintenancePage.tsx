import Link from "next/link";
import Background from "@/components/Background";
import PageStatusGuard from "@/components/PageStatusGuard";
import type { PageKey } from "@/lib/settings";

export default function MaintenancePage({
  title,
  page,
}: {
  title: string;
  page: PageKey;
}) {
  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden bg-primary px-8 py-6 text-center text-white sm:px-6 sm:py-16">
      <Background />
      <PageStatusGuard page={page} expected="maintenance" />
      <div className="relative z-10 w-full max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent sm:text-sm sm:tracking-[0.24em]">
          Komisi Pemilihan Ketua Himpunan Mahasiswa Elektro
        </p>
        <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
          <span className="text-accent">Maintenance</span>
          <span className="mx-2 font-normal text-white/70 sm:mx-3">|</span>
          KPK <span className="text-accent">2026</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-blue-100/85 sm:text-base">
          Halaman {title} sedang dalam perbaikan. Silakan kembali lagi nanti.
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
