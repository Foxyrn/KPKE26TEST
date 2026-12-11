import { notFound, redirect } from "next/navigation";
import { User } from "lucide-react";
import Background from "@/components/Background";
import MaintenancePage from "@/components/MaintenancePage";
import PageStatusGuard from "@/components/PageStatusGuard";
import SessionGuard from "@/components/SessionGuard";
import VoterNavbar from "@/components/landing/VoterNavbar";
import { getVoterSessionState } from "@/lib/session";
import { getPageStatus } from "@/lib/settings";
import { getVoterState, getVotingState } from "@/lib/voting";

export const metadata = {
  title: "Profil",
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const pageStatus = await getPageStatus("profile");
  if (pageStatus === "hidden") notFound();
  if (pageStatus === "maintenance") {
    return <MaintenancePage title="Profil Pemilih" page="profile" />;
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
  const isOpen = voting.status === "open";

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden bg-primary text-white">
      <Background />
      <PageStatusGuard page="profile" />
      <SessionGuard />
      <VoterNavbar name={name} nim={session.nim} votingOpen={isOpen} />

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-md">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary">
            <User className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-black">Profil Pemilih</h1>
          <dl className="mt-6 space-y-3 text-left">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                Nama
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-white">{name}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-widest text-blue-100/60">
                NIM
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-white">
                {session.nim}
              </dd>
            </div>
          </dl>
          <p className="mt-6 text-xs leading-relaxed text-blue-100/50">
            Fitur ganti password akan tersedia pada tahap berikutnya.
          </p>
        </div>
      </main>
    </div>
  );
}
