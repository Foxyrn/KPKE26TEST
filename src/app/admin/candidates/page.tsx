import Image from "next/image";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CandidateForm from "@/components/admin/CandidateForm";
import DeleteCandidateButton from "@/components/admin/DeleteCandidateButton";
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
          <h1 className="text-2xl font-semibold text-slate-900">
            Data Kandidat
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {candidates.length} pasangan calon terdaftar.
          </p>
        </header>

        <CandidateForm />

        {candidates.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            Belum ada kandidat.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {candidates.map((candidate) => (
              <article
                key={candidate.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex gap-4">
                  {candidate.imageSrc ? (
                    <Image
                      src={candidate.imageSrc}
                      alt={candidate.name}
                      width={96}
                      height={120}
                      className="h-[120px] w-24 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-[120px] w-24 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                      No Foto
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">
                          Paslon {candidate.number}
                        </p>
                        <h2 className="truncate text-base font-semibold text-slate-900">
                          {candidate.name}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {candidate.nim || "-"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {candidate.voteCount} suara
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="line-clamp-2">
                        <span className="font-medium text-slate-900">
                          Visi:
                        </span>{" "}
                        {candidate.vision || "-"}
                      </p>
                      <p className="line-clamp-3">
                        <span className="font-medium text-slate-900">
                          Misi:
                        </span>{" "}
                        {candidate.mission || "-"}
                      </p>
                    </div>

                    <div className="mt-3">
                      <DeleteCandidateButton id={candidate.id} />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
