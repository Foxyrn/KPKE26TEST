export default function Footer() {
  return (
    <footer className="relative z-20 mt-auto border-t border-white/10 bg-primary/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-center sm:px-6 md:flex-row md:text-left">
        <div className="flex flex-col items-center gap-0.5 md:items-start">
          <p className="text-sm font-bold text-white">
            KPK <span className="text-accent">2026</span>
          </p>
          <p className="text-[11px] leading-relaxed text-blue-100/70 sm:text-xs">
            Komisi Pemilihan Ketua Himpunan Mahasiswa Elektro
          </p>
        </div>

        <div className="flex flex-col items-center gap-0.5 md:items-end">
          <a
            href="https://www.instagram.com/bagsss_w/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded text-[11px] leading-relaxed text-blue-100/70 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:text-xs"
          >
            Developed by <span className="font-medium text-white">Wilcraft</span>
          </a>
          <p className="text-[11px] leading-relaxed text-blue-100/60 sm:text-xs">
            © 2026 KPK
          </p>
        </div>
      </div>
    </footer>
  );
}
