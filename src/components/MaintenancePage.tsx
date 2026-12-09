import Link from "next/link";
import { Wrench } from "lucide-react";
import Background from "@/components/Background";

export default function MaintenancePage({ title }: { title: string }) {
  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden bg-primary px-4 py-12 text-white">
      <Background blur />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/20 text-amber-200">
          <Wrench className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-blue-100/80">
          Halaman ini sedang dalam perbaikan. Silakan kembali lagi nanti.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-bold text-primary transition hover:bg-yellow-300"
        >
          Kembali ke Login
        </Link>
      </div>
    </main>
  );
}
