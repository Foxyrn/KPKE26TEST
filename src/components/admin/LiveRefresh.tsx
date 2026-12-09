"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function LiveRefresh({
  intervalMs = 15_000,
}: {
  intervalMs?: number;
}) {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let resetTimer: number | undefined;

    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      setRefreshing(true);
      router.refresh();
      setUpdatedAt(new Date());
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => setRefreshing(false), 1_000);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };

    const interval = window.setInterval(refresh, intervalMs);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(resetTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [intervalMs, router]);

  return (
    <div className="flex items-center gap-2 text-xs text-slate-500">
      <span
        className={`h-2 w-2 rounded-full ${
          refreshing ? "bg-amber-400" : "bg-emerald-500"
        }`}
      />
      <span className="font-medium text-slate-600">Live</span>
      {updatedAt && (
        <span className="text-slate-400">
          ·{" "}
          {updatedAt.toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </span>
      )}
    </div>
  );
}
