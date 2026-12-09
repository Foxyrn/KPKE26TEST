"use client";

import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="relative z-20 mt-auto bg-black/50 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-0.5 px-4 py-2 text-center sm:px-6 sm:py-2.5 md:flex-row md:gap-2 md:text-left">
        <div className="flex flex-col items-center gap-0 md:items-start">
          <p className="text-xs font-bold text-white sm:text-sm">
            KPK <span className="text-accent">2026</span>
          </p>
          <p className="text-[10px] leading-relaxed text-blue-100/70 sm:text-xs">
            Komisi Pemilihan Ketua Himpunan Mahasiswa Elektro
          </p>
        </div>

        <div className="hidden flex-col items-center gap-0 md:flex md:items-end">
          <a
            href="https://www.instagram.com/bagsss_w/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded text-xs text-blue-100/70 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          >
            Developed by <span className="font-medium text-white">Wilcraft</span>
          </a>
          <p className="text-xs text-blue-100/60">© 2026 KPK</p>
        </div>
      </div>
    </footer>
  );
}
