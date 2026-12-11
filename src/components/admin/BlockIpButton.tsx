"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2, Unlock } from "lucide-react";
import {
  blockCloudflareIp,
  unblockCloudflareIp,
} from "@/actions/admin-cloudflare";

export default function BlockIpButton({
  ip,
  blocked,
}: {
  ip: string;
  blocked: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    const question = blocked
      ? `Buka blokir IP ${ip} di Cloudflare?`
      : `Blokir IP ${ip} di Cloudflare?`;
    if (!window.confirm(question)) return;

    setLoading(true);
    const result = blocked
      ? await unblockCloudflareIp(ip)
      : await blockCloudflareIp(ip);
    setLoading(false);

    window.alert(result.message);
    if (result.success) {
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
        blocked
          ? "border-slate-300 text-slate-600 hover:bg-slate-50"
          : "border-red-200 text-red-600 hover:bg-red-50"
      }`}
      title={blocked ? `Buka blokir ${ip}` : `Blokir ${ip} di Cloudflare`}
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : blocked ? (
        <Unlock className="h-3 w-3" />
      ) : (
        <Ban className="h-3 w-3" />
      )}
      {blocked ? "Buka blokir" : "Blokir"}
    </button>
  );
}
