import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Vote } from "lucide-react";
import Background from "@/components/Background";
import MaintenancePage from "@/components/MaintenancePage";
import PageStatusGuard from "@/components/PageStatusGuard";
import SessionGuard from "@/components/SessionGuard";
import VoterNavbar from "@/components/landing/VoterNavbar";
import { getVoterSessionState } from "@/lib/session";
import { getPageStatus } from "@/lib/settings";
import { getVoterState, getVotingState } from "@/lib/voting";

export const metadata = {
  title: "Bilik Suara",
};

export const dynamic = "force-dynamic";

export default async function VotingPage() {
  const pageStatus = await getPageStatus("voting");
  if (pageStatus === "hidden") notFound();
  if (pageStatus === "maintenance") {
    return <MaintenancePage title="Bilik Suara" page="voting" />;
  }

  const { session, reason } = await getVoterSessionState();
  if (!session) {
    redirect(
      reason === "kicked"
        ? "/login?force=1&reason=kicked"
        : "/login?force=1",
    );
  }

  const [voting, voter] = await Promise.all([
    getVotingState(),
    getVoterState(session.nim),
  ]);

  const name = voter?.name ?? session.name;
  const hasVoted = voter?.hasVoted ?? false;
  const isOpen = voting.status === "open";

  const message = hasVoted
    ? "Anda sudah menyalurkan hak suara."
    : isOpen
      ? "Halaman pemilihan sedang disiapkan. Silakan kembali lagi."
      : "Voting sedang ditutup.";

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden bg-primary text-white">
      <Background />
      <PageStatusGuard page="voting" />
      <SessionGuard />
      <VoterNavbar name={name} nim={session.nim} votingOpen={isOpen} />

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/20 text-accent">
            <Vote className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-black">Bilik Suara</h1>
          <p className="mt-2 text-sm leading-relaxed text-blue-100/80">
            {message}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-bold text-primary transition hover:bg-yellow-300"
          >
            Kembali ke Landing
          </Link>
        </div>
      </main>
    </div>
  );
}
