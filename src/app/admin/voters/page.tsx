import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ResetPasswordButton from "@/components/admin/ResetPasswordButton";
import VoterImportForms from "@/components/admin/VoterImportForms";
import { getVoterTokens, getVotersList } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = {
  title: "Data Pemilih",
};

function formatDate(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AdminVotersPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const [voters, tokens] = await Promise.all([
    getVotersList(),
    getVoterTokens(),
  ]);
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
            <table className="w-full min-w-[1450px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">NIM</th>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Password Hash</th>
                  <th className="px-4 py-3 font-medium">Status Vote</th>
                  <th className="px-4 py-3 font-medium">Device ID</th>
                  <th className="px-4 py-3 font-medium">Telegram Chat ID</th>
                  <th className="px-4 py-3 font-medium">Token Voting</th>
                  <th className="px-4 py-3 font-medium">Fixed Token</th>
                  <th className="px-4 py-3 font-medium">Dibuat</th>
                  <th className="px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {voters.map((voter) => {
                  const token = tokens.get(voter.nim);
                  return (
                  <tr key={voter.nim} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-sm text-slate-900">
                      {voter.nim}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{voter.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className="block max-w-[220px] break-all font-mono text-[11px] text-slate-500"
                        title={voter.passwordHash}
                      >
                        {voter.passwordHash || "-"}
                      </span>
                    </td>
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
                    <td className="px-4 py-3">
                      <span
                        className="block max-w-[180px] break-all font-mono text-[10px] text-slate-500"
                        title={voter.deviceId ?? ""}
                      >
                        {voter.deviceId || "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {voter.telegramChatId ?? "-"}
                    </td>
                    <td className="px-4 py-3">
                      {token ? (
                        <div className="flex flex-col gap-1">
                          <code className="w-fit rounded bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-slate-800">
                            {token.token}
                          </code>
                          <span
                            className={`w-fit rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              token.isUsed
                                ? "bg-slate-100 text-slate-500"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {token.isUsed ? "Terpakai" : "Aktif"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="block max-w-[140px] break-all font-mono text-[11px] font-bold text-slate-700"
                        title={voter.fixedToken ?? ""}
                      >
                        {voter.fixedToken || "-"}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3 text-xs text-slate-500"
                      title={voter.createdAt ?? ""}
                    >
                      {formatDate(voter.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <ResetPasswordButton nim={voter.nim} />
                    </td>
                  </tr>
                  );
                })}

                {voters.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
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
          Password baru digenerate acak 8 karakter (huruf + angka) dan
          ditampilkan sekali saat import/tambah. Fixed Token adalah token
          cadangan tanpa kedaluwarsa yang hanya diketahui admin.
        </p>
      </div>
    </AdminShell>
  );
}
