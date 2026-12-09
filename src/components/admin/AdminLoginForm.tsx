"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { adminLogin } from "@/actions/admin-auth";
import { confirmCaptcha } from "@/actions/captcha";
import Background from "@/components/Background";

export default function AdminLoginForm({
  captchaVerified: initialCaptchaVerified = false,
  cloudflareEnabled = true,
}: {
  captchaVerified?: boolean;
  cloudflareEnabled?: boolean;
}) {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [captchaChecking, setCaptchaChecking] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(
    initialCaptchaVerified,
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (usernameRef.current) {
      usernameRef.current.value =
        sessionStorage.getItem("kpk_admin_username") ?? "";
    }
    if (passwordRef.current) {
      passwordRef.current.value =
        sessionStorage.getItem("kpk_admin_password") ?? "";
    }
  }, []);

  const resetCaptcha = () => {
    turnstileRef.current?.reset();
    setCaptchaToken(null);
  };

  const handleCaptchaSuccess = async (token: string) => {
    setCaptchaToken(token);
    setCaptchaFailed(false);
    setCaptchaChecking(true);
    setError("");

    const result = await confirmCaptcha(token);

    setCaptchaChecking(false);
    if (result.success) {
      setCaptchaVerified(true);
    } else {
      setError(result.message ?? "Verifikasi captcha gagal.");
      turnstileRef.current?.reset();
      setCaptchaToken(null);
    }
  };

  const handleSubmit = async (formData: FormData) => {
    if (cloudflareEnabled && !captchaVerified && !captchaToken) {
      setError("Selesaikan verifikasi captcha terlebih dahulu.");
      return;
    }

    formData.set("cf-turnstile-response", captchaToken ?? "");
    setError("");
    setLoading(true);

    const result = await adminLogin(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
      if ("captchaExpired" in result && result.captchaExpired) {
        setCaptchaVerified(false);
      }
      resetCaptcha();
    }
  };

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const submitDisabled =
    loading ||
    captchaChecking ||
    (cloudflareEnabled && !captchaVerified && !captchaToken);

  return (
    <main
      data-login-page="true"
      className="relative isolate flex flex-1 items-center justify-center overflow-hidden bg-primary px-8 py-6 text-white sm:px-5 sm:py-10"
    >
      <Background />

      <section className="relative z-10 flex max-h-full w-full max-w-[400px] flex-col items-center">
        <div className="w-full overflow-hidden rounded-[22px] border border-[#3b5b8a]/70 bg-gradient-to-b from-[#0c2450] to-[#081a38] p-3 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:rounded-[24px] sm:p-[30px]">
          <header className="text-center">
            <h1 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
              Masuk <span className="text-accent">Admin</span>
            </h1>

            <p className="mt-1.5 text-[11px] leading-relaxed text-blue-100/75 sm:text-xs">
              Area terbatas panitia KPK 2026.
              <br />
              Gunakan username dan password admin.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="mx-auto mt-3 w-[88%] rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-2 text-center text-[11px] font-medium text-red-100 sm:w-full sm:text-xs"
            >
              {error}
            </div>
          )}

          <form action={handleSubmit} className="mt-5 space-y-3">
            <div className="mx-auto w-[88%] space-y-3 sm:w-full">
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-blue-100/55" />

                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Masukkan username"
                  aria-label="Username"
                  ref={usernameRef}
                  onChange={(event) => {
                    sessionStorage.setItem(
                      "kpk_admin_username",
                      event.target.value,
                    );
                  }}
                  required
                  disabled={loading}
                  className="h-10 w-full rounded-xl border border-[#3b5b8a]/70 bg-[#081a38] pl-12 pr-4 text-xs text-white outline-none transition placeholder:text-blue-100/40 focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:text-sm"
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
                  ref={passwordRef}
                  onChange={(event) => {
                    sessionStorage.setItem(
                      "kpk_admin_password",
                      event.target.value,
                    );
                  }}
                  required
                  disabled={loading}
                  className="h-10 w-full rounded-xl border border-[#3b5b8a]/70 bg-[#081a38] pl-12 pr-12 text-xs text-white outline-none transition placeholder:text-blue-100/40 focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:text-sm"
                />

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-blue-100/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {cloudflareEnabled && (
              <div className="mx-auto flex min-h-[65px] w-[88%] items-center justify-center overflow-hidden pt-1 sm:w-full">
              {captchaVerified ? (
                <div className="flex w-[88%] items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-[10px] font-medium text-emerald-100 sm:w-full sm:text-[11px]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  Terverifikasi
                </div>
              ) : captchaFailed ? (
                <p className="w-[88%] text-center text-[11px] text-red-200 sm:w-full">
                  Captcha gagal dimuat, refresh halaman.
                </p>
              ) : siteKey ? (
                <div className="relative flex w-full items-center justify-center">
                  {(!captchaLoaded || captchaChecking) && (
                    <div
                      aria-live="polite"
                      className="absolute inset-0 z-20 flex items-center justify-center gap-2 text-[11px] text-blue-100/55"
                    >
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {captchaChecking
                        ? "Memverifikasi captcha..."
                        : "Memuat verifikasi keamanan..."}
                    </div>
                  )}

                  <div
                    className={`w-full transition-opacity duration-200 ${
                      captchaLoaded && !captchaChecking
                        ? "opacity-100"
                        : "opacity-0"
                    }`}
                  >
                    <Turnstile
                      ref={turnstileRef}
                      siteKey={siteKey}
                      className="origin-center max-[335px]:scale-[0.68] min-[336px]:max-[359px]:scale-[0.76] min-[360px]:max-[387px]:scale-[0.84] min-[388px]:max-[400px]:scale-[0.9] min-[401px]:max-[415px]:scale-[0.94] min-[416px]:max-[428px]:scale-[0.98] min-[429px]:scale-100"
                      options={{
                        action: "admin-login",
                        theme: "dark",
                        size: "flexible",
                      }}
                      onWidgetLoad={() => setCaptchaLoaded(true)}
                      onSuccess={handleCaptchaSuccess}
                      onExpire={() => setCaptchaToken(null)}
                      onError={() => {
                        setCaptchaLoaded(true);
                        setCaptchaChecking(false);
                        setCaptchaFailed(true);
                      }}
                    />
                  </div>
                </div>
              ) : (
                <p className="w-[88%] text-center text-[11px] text-red-200">
                  Captcha belum dikonfigurasi.
                </p>
              )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitDisabled}
              className="mx-auto flex h-10 w-[88%] items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[11px] font-bold text-primary shadow-lg transition hover:bg-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c2450] disabled:cursor-not-allowed disabled:opacity-70 sm:h-11 sm:w-full sm:text-xs"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-3 flex items-center justify-center gap-2 text-center text-[9px] text-blue-100/60 sm:mt-4 sm:text-[10px]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Akses terbatas panitia KPK 2026</span>
          </div>
        </div>

        <Link
          href="/login"
          className="mt-3 text-[10px] font-semibold text-blue-100/60 transition hover:text-accent sm:text-[11px]"
        >
          Kembali ke halaman pemilih
        </Link>
      </section>
    </main>
  );
}
