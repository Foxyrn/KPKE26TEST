"use client";

import { useEffect } from "react";

export default function SessionGuard() {
  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const response = await fetch("/api/voter-session", {
          cache: "no-store",
        });
        if (!response.ok) return;

        const data = (await response.json()) as {
          valid?: boolean;
          reason?: string;
        };

        if (!cancelled && !data.valid) {
          const reason =
            data.reason === "kicked" ? "&reason=kicked" : "";
          window.location.replace(`/login?force=1${reason}`);
        }
      } catch {
        // abaikan error jaringan; cek berikutnya akan mencoba lagi
      }
    };

    void check();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void check();
      }
    }, 15_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void check();
      }
    };

    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
