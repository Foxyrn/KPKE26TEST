import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getCandidatesList } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = {
  title: "Data Kandidat",
};

export default async function AdminCandidatesPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const candidates = await getCandidatesList();

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            KPK 2026
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Data Kandidat
          </h1>
          <p className="mt-1 text-sm text-blue-100/60">
            {candidates.length} pasangan calon terdaftar.
          </p>
        </header>

        {candidates.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-blue-100/50">
            Belum ada kandidat.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {candidates.map((candidate) => (
              <article
                key={candidate.id}
                className="rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-widest text-blue-100/60">
                      Paslon {candidate.number}
                    </p>
                    <h2 className="mt-1 truncate text-lg font-bold text-white">
                      {candidate.name}
                    </h2>
                    <p className="text-xs font-mono text-blue-100/60">
                      {candidate.nim || "-"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent/15 px-3 py-1 text-sm font-bold text-accent">
                    {candidate.voteCount} suara
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm text-blue-100/75">
                  <p>
                    <span className="font-semibold text-white">Visi:</span>{" "}
                    {candidate.vision || "-"}
                  </p>
                  <p>
                    <span className="font-semibold text-white">Misi:</span>{" "}
                    {candidate.mission || "-"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
