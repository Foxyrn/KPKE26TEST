"use client";

import { useState } from "react";
import { Copy, KeyRound, Loader2 } from "lucide-react";
import { resetVoterPassword } from "@/actions/admin-voters";

type Credential = { nim: string; password: string };

export default function ResetPasswordButton({ nim }: { nim: string }) {
  const [loading, setLoading] = useState(false);
  const [credential, setCredential] = useState<Credential | null>(null);
  const [copied, setCopied] = useState(false);

  const handleReset = async () => {
    if (
      !window.confirm(
        `Reset password untuk NIM ${nim}? Password baru akan ditampilkan sekali.`,
      )
    ) {
      return;
    }

    setLoading(true);
    setCredential(null);
    setCopied(false);
    const result = await resetVoterPassword(nim);
    setLoading(false);

    if (!result.success) {
      window.alert(result.message);
      return;
    }

    if ("credential" in result && result.credential) {
      setCredential(result.credential);
    }
  };

  const copyPassword = async () => {
    if (!credential) return;
    try {
      await navigator.clipboard.writeText(credential.password);
      setCopied(true);
    } catch {
      window.prompt("Salin password baru:", credential.password);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleReset}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <KeyRound className="h-3.5 w-3.5" />
        )}
        Reset Password
      </button>

      {credential && (
        <div className="w-48 rounded-lg border border-emerald-200 bg-emerald-50 p-2">
          <div className="flex items-center justify-between gap-2">
            <code className="font-mono text-sm font-semibold text-emerald-900">
              {credential.password}
            </code>
            <button
              type="button"
              onClick={copyPassword}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-emerald-700 transition hover:bg-emerald-100"
            >
              <Copy className="h-3 w-3" />
              {copied ? "Tersalin" : "Salin"}
            </button>
          </div>
          <p className="mt-1 text-[10px] leading-snug text-emerald-700">
            Tampil sekali. Simpan sekarang dan berikan ke pemilih.
          </p>
        </div>
      )}
    </div>
  );
}
