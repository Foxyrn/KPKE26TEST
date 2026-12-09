"use client";

import { useEffect } from "react";
import type { PageKey } from "@/lib/settings";

export default function PageStatusGuard({ page }: { page: PageKey }) {
  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const response = await fetch(`/api/page-status?page=${page}`, {
          cache: "no-store",
        });
        if (!response.ok) return;

        const data = (await response.json()) as { status?: string };
        if (!cancelled && data.status && data.status !== "active") {
          window.location.reload();
        }
      } catch {
        // abaikan error jaringan; cek berikutnya akan mencoba lagi
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void check();
      }
    };

    void check();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void check();
      }
    }, 60_000);

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [page]);

  return null;
}
