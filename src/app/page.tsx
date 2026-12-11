import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  ShieldCheck,
  Vote,
} from "lucide-react";
import Background from "@/components/Background";
import MaintenancePage from "@/components/MaintenancePage";
import PageStatusGuard from "@/components/PageStatusGuard";
import SessionGuard from "@/components/SessionGuard";
import VoterNavbar from "@/components/landing/VoterNavbar";
import { formatSchedule } from "@/lib/format";
import { getVoterSessionState } from "@/lib/session";
import { getPageStatus } from "@/lib/settings";
import { getVoterState, getVotingState } from "@/lib/voting";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: HomeProps) {
  const pageStatus = await getPageStatus("landing");
  if (pageStatus === "hidden") notFound();
  if (pageStatus === "maintenance") {
    return <MaintenancePage title="Landing Page" page="landing" />;
  }

  const { session, reason } = await getVoterSessionState();
  if (!session) {
    redirect(
      reason === "kicked"
        ? "/login?force=1&reason=kicked"
        : "/login?force=1",
    );
  }

  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : "";

  const [voting, voter] = await Promise.all([
    getVotingState(),
    getVoterState(session.nim),
  ]);

  const name = voter?.name ?? session.name;
  const hasVoted = voter?.hasVoted ?? false;
  const isOpen = voting.status === "open";

  const steps = [
    {
      icon: KeyRound,
      title: "Ambil token",
      description: "Ambil token melalui bot Telegram resmi KPK 2026.",
    },
    {
      icon: Vote,
      title: "Pilih paslon",
      description: "Tentukan pilihanmu di bilik suara.",
    },
    {
      icon: CheckCircle2,
      title: "Sahkan",
      description: "Masukkan token untuk merekam suara.",
    },
  ];

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden bg-primary text-white">
      <Background />
      <PageStatusGuard page="landing" />
      <SessionGuard />
      <VoterNavbar name={name} nim={session.nim} votingOpen={isOpen} />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="w-full">
          {notice === "kicked" && (
            <div className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">
              Login berhasil. Sesi di perangkat lain telah dikeluarkan.
            </div>
          )}
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent sm:text-sm">
            Komisi Pemilihan Ketua Himpunan Mahasiswa Elektro
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
            Selamat datang, <span className="text-accent">{name}</span>
          </h1>
          <p className="mt-2 text-sm text-blue-100/70 sm:text-base">
            NIM {session.nim} •{" "}
            {hasVoted ? "Hak suara sudah digunakan" : "Hak suara belum digunakan"}
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                Status Voting
              </p>
              <p
                className={`mt-1 text-lg font-bold ${
                  isOpen ? "text-emerald-300" : "text-red-300"
                }`}
              >
                {isOpen ? "Dibuka" : "Ditutup"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                Jadwal
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                {voting.start && voting.end
                  ? `${formatSchedule(voting.start)} – ${formatSchedule(voting.end)}`
                  : "Belum dijadwalkan"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                Hak Suara
              </p>
              <p
                className={`mt-1 text-sm font-semibold ${
                  hasVoted ? "text-emerald-300" : "text-white"
                }`}
              >
                {hasVoted ? "Sudah digunakan" : "Belum digunakan"}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                <step.icon className="h-5 w-5 text-accent" />
                <p className="mt-2 text-sm font-bold text-white">
                  {step.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-blue-100/65">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            {hasVoted ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-5 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-200" />
                <p className="font-bold text-emerald-100">
                  Terima kasih! Suara Anda sudah tercatat.
                </p>
                <p className="text-sm text-emerald-100/80">
                  Anda tidak dapat menyalurkan suara lagi.
                </p>
              </div>
            ) : !isOpen ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/15 p-5 text-center">
                <Clock className="h-6 w-6 text-amber-200" />
                <p className="font-bold text-amber-100">
                  Voting belum dibuka atau sudah ditutup.
                </p>
                {voting.start && voting.end && (
                  <p className="text-sm text-amber-100/80">
                    Jadwal: {formatSchedule(voting.start)} –{" "}
                    {formatSchedule(voting.end)}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/voting"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-primary shadow-lg transition hover:bg-yellow-300 sm:text-base"
                >
                  Masuk Bilik Suara
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="flex items-center gap-1.5 text-xs text-blue-100/60">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  1 NIM 1 suara, token sekali pakai.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
