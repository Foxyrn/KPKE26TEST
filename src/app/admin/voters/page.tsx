import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import VoterImportForms from "@/components/admin/VoterImportForms";
import { getVotersList } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = {
  title: "Data Pemilih",
};

export default async function AdminVotersPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const voters = await getVotersList();
  const totalVoted = voters.filter((voter) => voter.hasVoted).length;

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">
            Data Pemilih
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {voters.length} pemilih · {totalVoted} sudah memilih ·{" "}
            {voters.length - totalVoted} belum memilih
          </p>
        </header>

        <VoterImportForms />

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">NIM</th>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Status Vote</th>
                  <th className="px-4 py-3 font-medium">Perangkat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {voters.map((voter) => (
                  <tr key={voter.nim} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-sm text-slate-900">
                      {voter.nim}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{voter.name}</td>
                    <td className="px-4 py-3">
                      {voter.hasVoted ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          Sudah
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                          Belum
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {voter.deviceLocked ? "Terkunci" : "-"}
                    </td>
                  </tr>
                ))}

                {voters.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-sm text-slate-500"
                    >
                      Belum ada data pemilih. Import JSON atau tambah manual di
                      atas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Password default pemilih baru adalah NIM. Pemilih yang login lewat
          Google tidak memakai password.
        </p>
      </div>
    </AdminShell>
  );
}
