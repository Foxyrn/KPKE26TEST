import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ResetPasswordButton from "@/components/admin/ResetPasswordButton";
import VoterBackup from "@/components/admin/VoterBackup";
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
        <VoterBackup voters={voters} />

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1550px] table-fixed text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr className="h-12">
                  <th className="w-[130px] px-4 py-3 font-medium">NIM</th>
                  <th className="w-[180px] px-4 py-3 font-medium">Nama</th>
                  <th className="w-[110px] px-4 py-3 font-medium">Password</th>
                  <th className="w-[140px] px-4 py-3 font-medium">
                    Password Hash
                  </th>
                  <th className="w-[100px] px-4 py-3 font-medium">
                    Status Vote
                  </th>
                  <th className="w-[150px] px-4 py-3 font-medium">Device ID</th>
                  <th className="w-[130px] px-4 py-3 font-medium">
                    Telegram Chat ID
                  </th>
                  <th className="w-[150px] px-4 py-3 font-medium">
                    Token Voting
                  </th>
                  <th className="w-[130px] px-4 py-3 font-medium">
                    Fixed Token
                  </th>
                  <th className="w-[160px] px-4 py-3 font-medium">Dibuat</th>
                  <th className="w-[170px] px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {voters.map((voter) => {
                  const token = tokens.get(voter.nim);
                  return (
                    <tr key={voter.nim} className="h-16 hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-sm text-slate-900">
                        <span className="block truncate" title={voter.nim}>
                          {voter.nim}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="block truncate" title={voter.name}>
                          {voter.name}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <code
                          className="block select-all truncate font-mono text-xs font-semibold text-slate-800"
                          title="Klik untuk memilih password"
                        >
                          {voter.passwordPlain || "-"}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="block truncate font-mono text-[10px] text-slate-400"
                          title={voter.passwordHash}
                        >
                          {voter.passwordHash || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {voter.hasVoted ? (
                          <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            Sudah
                          </span>
                        ) : (
                          <span className="whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                            Belum
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="block truncate font-mono text-[10px] text-slate-500"
                          title={voter.deviceId ?? ""}
                        >
                          {voter.deviceId || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="block truncate font-mono text-xs text-slate-600"
                          title={String(voter.telegramChatId ?? "")}
                        >
                          {voter.telegramChatId ?? "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {token ? (
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <code className="rounded bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-slate-800">
                              {token.token}
                            </code>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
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
                          className="block truncate font-mono text-[11px] font-bold text-slate-700"
                          title={voter.fixedToken ?? ""}
                        >
                          {voter.fixedToken || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        <span
                          className="block truncate"
                          title={voter.createdAt ?? ""}
                        >
                          {formatDate(voter.createdAt)}
                        </span>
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
                      colSpan={11}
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
          Password asli tampil di kolom <strong>Password</strong> (khusus
          admin). Password acak 8 karakter dibuat saat import/tambah/reset.
          Fixed Token tetap token cadangan tanpa kedaluwarsa.
        </p>
      </div>
    </AdminShell>
  );
}
