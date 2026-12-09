"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Database, Download, Loader2, Upload } from "lucide-react";
import { loadVotersBackup } from "@/actions/admin-voters";
import type { AdminVoter } from "@/lib/admin-data";

type Message = { type: "success" | "error"; text: string } | null;
type Credential = { nim: string; password: string };

export default function VoterBackup({ voters }: { voters: AdminVoter[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);

  const handleSave = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      voters: voters.map((voter) => ({
        nim: voter.nim,
        name: voter.name,
        password_plain: voter.passwordPlain,
        password_hash: voter.passwordHash,
        has_voted: voter.hasVoted,
        is_active: voter.isActive,
        device_id: voter.deviceId,
        telegram_chat_id: voter.telegramChatId,
        fixed_token: voter.fixedToken,
        created_at: voter.createdAt,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:T]/g, "-");
    link.href = url;
    link.download = `kpk26-voters-${stamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage({
      type: "success",
      text: `Backup ${voters.length} pemilih diunduh.`,
    });
  };

  const handleLoad = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage({ type: "error", text: "Pilih file backup (.json) dulu." });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: "error", text: "File backup maksimal 10 MB." });
      return;
    }

    setLoading(true);
    setMessage(null);
    setCredentials([]);

    const text = await file.text();
    const result = await loadVotersBackup(text);
    setLoading(false);
    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });

    if (result.success) {
      if ("credentials" in result && Array.isArray(result.credentials)) {
        setCredentials(result.credentials);
      }
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    }
  };

  const downloadCsv = () => {
    if (credentials.length === 0) return;
    const lines = [
      "NIM,Password",
      ...credentials.map(
        (credential) => `${credential.nim},${credential.password}`,
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kpk26-password-load.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Database className="h-4 w-4 text-slate-500" />
        <h2 className="text-sm font-semibold text-slate-900">
          Save &amp; Load Data
        </h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        Backup seluruh kolom tabel: NIM, nama, password, hash, status vote,
        status aktif, device, Telegram, fixed token, dan tanggal dibuat.{" "}
        <strong>Token Voting tidak disertakan.</strong>
      </p>

      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          Save Data ({voters.length})
        </button>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={() => setMessage(null)}
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 sm:w-auto"
          />
          <button
            type="button"
            onClick={handleLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {loading ? "Memuat..." : "Load Data"}
          </button>
        </div>
      </div>

      {message && (
        <p
          className={`mt-2 text-xs ${
            message.type === "success" ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}

      {credentials.length > 0 && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-amber-900">
              Password baru dibuat otomatis untuk {credentials.length} NIM
              (password kosong di file backup).
            </p>
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-800"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </button>
          </div>
          <div className="mt-2 max-h-40 overflow-auto rounded-md border border-amber-200 bg-white">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-amber-100">
                {credentials.map((credential) => (
                  <tr key={credential.nim}>
                    <td className="p-2 font-mono">{credential.nim}</td>
                    <td className="p-2 font-mono font-bold">
                      {credential.password}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
