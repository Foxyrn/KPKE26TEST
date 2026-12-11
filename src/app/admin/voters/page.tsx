import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import DeleteAllVotersButton from "@/components/admin/DeleteAllVotersButton";
import VoterBackup from "@/components/admin/VoterBackup";
import VoterCards from "@/components/admin/VoterCards";
import VoterImportForms from "@/components/admin/VoterImportForms";
import {
  getVoterTokens,
  getVotersList,
  type VoterToken,
} from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = {
  title: "Data Pemilih",
};

export default async function AdminVotersPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const [voters, tokens] = await Promise.all([
    getVotersList(),
    getVoterTokens(),
  ]);
  const tokenRecord = Object.fromEntries(tokens) as Record<
    string,
    VoterToken
  >;
  const totalVoted = voters.filter((voter) => voter.hasVoted).length;

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              Data Pemilih
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {voters.length} pemilih · {totalVoted} sudah memilih ·{" "}
              {voters.length - totalVoted} belum memilih
            </p>
          </div>
          <DeleteAllVotersButton count={voters.length} />
        </header>

        <VoterImportForms />
        <VoterBackup voters={voters} />
        <VoterCards voters={voters} tokens={tokenRecord} />

        <p className="text-xs text-slate-500">
          Password asli tampil di setiap kartu (khusus admin). Password acak 8
          karakter dibuat saat import/tambah/reset. Nama diambil dari Database
          saat import/tambah dan bisa diedit lewat ikon pensil. Device
          ID/fingerprint muncul otomatis setelah pemilih login dari
          perangkatnya (import tidak bisa mengetahui perangkat). Nonaktifkan
          memblokir login manual dan Google berikutnya. Token Darurat dibuat
          admin, sekali pakai, dan berlaku 15 menit.
        </p>
      </div>
    </AdminShell>
  );
}
