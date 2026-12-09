import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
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
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            KPK 2026
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Data Pemilih
          </h1>
          <p className="mt-1 text-sm text-blue-100/60">
            {voters.length} pemilih · {totalVoted} sudah memilih ·{" "}
            {voters.length - totalVoted} belum memilih
          </p>
        </header>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/10 bg-[#06152d] text-xs uppercase tracking-wider text-blue-100/60">
                <tr>
                  <th className="p-4 font-semibold">NIM</th>
                  <th className="p-4 font-semibold">Nama</th>
                  <th className="p-4 font-semibold">Status Vote</th>
                  <th className="p-4 font-semibold">Perangkat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {voters.map((voter) => (
                  <tr key={voter.nim} className="transition hover:bg-white/5">
                    <td className="p-4 font-mono font-bold text-white">
                      {voter.nim}
                    </td>
                    <td className="p-4 text-blue-100/80">{voter.name}</td>
                    <td className="p-4">
                      {voter.hasVoted ? (
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-100">
                          Sudah
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-100">
                          Belum
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-xs text-blue-100/60">
                      {voter.deviceLocked ? "Terkunci" : "-"}
                    </td>
                  </tr>
                ))}

                {voters.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="p-8 text-center text-blue-100/50"
                    >
                      Belum ada data pemilih. Import data terlebih dahulu.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
