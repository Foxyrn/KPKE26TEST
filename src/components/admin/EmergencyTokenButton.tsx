"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { generateEmergencyToken } from "@/actions/admin-voters";

function formatExpiry(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export default function EmergencyTokenButton({
  nim,
  hasVoted,
}: {
  nim: string;
  hasVoted: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (hasVoted) return;

    setLoading(true);
    const result = await generateEmergencyToken(nim);
    setLoading(false);

    if (!result.success) {
      window.alert(result.message);
      return;
    }

    const token = "token" in result ? result.token : null;
    const expiresAt = "expiresAt" in result ? result.expiresAt : null;
    const expiry = expiresAt ? `\nBerlaku sampai: ${formatExpiry(expiresAt)}` : "";
    window.alert(
      `${result.message}\n\nToken: ${token ?? "-"}${expiry}\n\nBerikan token ini hanya kepada pemilih yang bersangkutan.`,
    );
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleGenerate}
      disabled={loading || hasVoted}
      title={
        hasVoted
          ? "Pemilih sudah menggunakan hak suara"
          : "Buat token darurat sekali pakai"
      }
      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-amber-200 px-2 py-2 text-xs font-medium text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <KeyRound className="h-3 w-3" />
      )}
      Token Darurat
    </button>
  );
}
