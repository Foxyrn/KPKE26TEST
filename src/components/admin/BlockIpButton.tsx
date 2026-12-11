"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2 } from "lucide-react";
import { blockCloudflareIp } from "@/actions/admin-cloudflare";

export default function BlockIpButton({ ip }: { ip: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleBlock = async () => {
    if (!window.confirm(`Blokir IP ${ip} di Cloudflare?`)) return;

    setLoading(true);
    const result = await blockCloudflareIp(ip);
    setLoading(false);

    if (!result.success) {
      window.alert(result.message);
      return;
    }

    window.alert(result.message);
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleBlock}
      disabled={loading}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[10px] font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
      title={`Blokir ${ip} di Cloudflare`}
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Ban className="h-3 w-3" />
      )}
      Blokir
    </button>
  );
}
