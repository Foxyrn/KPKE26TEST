"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { adminLogin } from "@/actions/admin-auth";
import Background from "@/components/Background";

export default function AdminLoginForm() {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const turnstileRef = useRef<TurnstileInstance | null>(null);

  const handleSubmit = async (formData: FormData) => {
    if (!captchaToken) {
      setError("Selesaikan verifikasi captcha terlebih dahulu.");
      return;
    }

    formData.set("cf-turnstile-response", captchaToken);
    setError("");
    setLoading(true);

    const result = await adminLogin(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
      turnstileRef.current?.reset();
      setCaptchaToken(null);
    }
  };

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden bg-primary px-4 py-10 text-white sm:px-6 sm:py-14">
      <Background blur />

      <section className="relative z-10 w-full max-w-2xl">
        <div className="rounded-[28px] border border-[#3b5b8a]/70 bg-gradient-to-b from-[#0c2450] to-[#081a38] p-6 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:p-10">
          <header className="text-center">
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Masuk <span className="text-accent">Admin</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-blue-100/75 sm:text-base">
              Area terbatas panitia KPK 2026.
              <br />
              Gunakan username dan password admin.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-center text-sm font-medium text-red-100"
            >
              {error}
            </div>
          )}

          <form action={handleSubmit} className="mt-6 space-y-4">
            <div className="relative">
              <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-blue-100/55" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="Masukkan username"
                aria-label="Username"
                required
                className="h-12 w-full rounded-xl border border-[#3b5b8a]/70 bg-[#081a38] pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-blue-100/40 focus:border-accent focus:ring-2 focus:ring-accent/30 sm:h-14 sm:text-base"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-blue-100/55" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Masukkan password"
                aria-label="Password"
                required
                className="h-12 w-full rounded-xl border border-[#3b5b8a]/70 bg-[#081a38] pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-blue-100/40 focus:border-accent focus:ring-2 focus:ring-accent/30 sm:h-14 sm:text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-blue-100/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            <div className="relative flex min-h-[70px] w-full items-center justify-center overflow-hidden">
              {siteKey ? (
                <>
                  {!captchaLoaded && (
                    <div
                      aria-live="polite"
                      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2 text-xs text-blue-100/55"
                    >
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memuat verifikasi keamanan...
                    </div>
                  )}
                  <div
                    className={`relative z-10 w-full transition-opacity duration-200 ${
                      captchaLoaded ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <Turnstile
                      ref={turnstileRef}
                      siteKey={siteKey}
                      options={{
                        action: "admin-login",
                        theme: "dark",
                        size: "flexible",
                      }}
                      onWidgetLoad={() => setCaptchaLoaded(true)}
                      onSuccess={(token) => setCaptchaToken(token)}
                      onExpire={() => setCaptchaToken(null)}
                      onError={() => {
                        setCaptchaLoaded(true);
                        setError("Captcha gagal dimuat. Muat ulang halaman.");
                      }}
                    />
                  </div>
                </>
              ) : (
                <p className="text-center text-xs text-red-200">
                  Captcha belum dikonfigurasi.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-primary shadow-lg transition hover:bg-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c2450] disabled:cursor-not-allowed disabled:opacity-70 sm:h-14 sm:text-base"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-3 border-t border-white/10 pt-5 text-center">
            <div className="flex items-center gap-2 text-xs text-blue-100/60">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Akses terbatas panitia KPK 2026.</span>
            </div>
            <Link
              href="/login"
              className="text-xs font-semibold text-blue-100/70 underline-offset-4 transition hover:text-accent hover:underline"
            >
              Kembali ke halaman pemilih
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
