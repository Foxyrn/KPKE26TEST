"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { googleLogin } from "@/actions/auth-google";
import { clientLogin } from "@/actions/auth";
import { confirmCaptcha } from "@/actions/captcha";
import Background from "@/components/Background";
import { playLoginReveal } from "@/lib/login-reveal";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

export default function LoginForm({
  initialError = "",
  initialNotice = "",
  captchaVerified: initialCaptchaVerified = false,
  cloudflareEnabled = true,
}: {
  initialError?: string;
  initialNotice?: string;
  captchaVerified?: boolean;
  cloudflareEnabled?: boolean;
}) {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const [deviceId, setDeviceId] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [captchaChecking, setCaptchaChecking] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(
    initialCaptchaVerified,
  );
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const nimRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;

    FingerprintJS.load()
      .then((fp) => fp.get())
      .then((result) => {
        if (mounted) setDeviceId(result.visitorId);
      })
      .catch(() => {
        if (mounted) {
          setError("Gagal menyiapkan perangkat. Muat ulang halaman.");
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!initialError) return;

    const url = new URL(window.location.href);
    if (!url.searchParams.has("error")) return;

    url.searchParams.delete("error");
    window.history.replaceState({}, "", url.toString());
  }, [initialError]);

  useEffect(() => {
    if (nimRef.current) {
      nimRef.current.value = sessionStorage.getItem("kpk_login_nim") ?? "";
    }
    if (passwordRef.current) {
      passwordRef.current.value =
        sessionStorage.getItem("kpk_login_password") ?? "";
    }
  }, []);

  const resetCaptcha = () => {
    turnstileRef.current?.reset();
    setCaptchaToken(null);
  };

  const clearLoginForm = () => {
    if (nimRef.current) nimRef.current.value = "";
    if (passwordRef.current) passwordRef.current.value = "";
    sessionStorage.removeItem("kpk_login_nim");
    sessionStorage.removeItem("kpk_login_password");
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

  const handleActionError = (result: {
    error: string;
    captchaExpired?: boolean;
  }) => {
    setError(result.error);
    setLoading(false);
    if (result.captchaExpired) {
      setCaptchaVerified(false);
    }
    resetCaptcha();
  };

  const handleGoogle = async (formData: FormData) => {
    if (!deviceId) {
      setError("Perangkat belum siap. Tunggu sebentar.");
      return;
    }
    if (cloudflareEnabled && !captchaVerified && !captchaToken) {
      setError("Selesaikan verifikasi captcha terlebih dahulu.");
      return;
    }

    formData.set("device_id", deviceId);
    formData.set("cf-turnstile-response", captchaToken ?? "");
    setError("");
    setLoading(true);

    const result = await googleLogin(formData);

    if (result?.error) {
      handleActionError(result);
    }
  };

  const handleManual = async (formData: FormData) => {
    if (!deviceId) {
      setError("Perangkat belum siap. Tunggu sebentar.");
      return;
    }
    if (cloudflareEnabled && !captchaVerified && !captchaToken) {
      setError("Selesaikan verifikasi captcha terlebih dahulu.");
      return;
    }

    formData.set("device_id", deviceId);
    formData.set("cf-turnstile-response", captchaToken ?? "");
    setError("");
    setLoading(true);

    const result = await clientLogin(formData);

    if (result?.redirectTo) {
      // Kartu terbelah dan video terungkap dulu, baru pindah halaman. loading
      // tetap true supaya tombol tidak bisa ditekan dua kali selama animasi.
      await playLoginReveal(cardRef.current, result.showIntro === true);
      router.push(result.redirectTo);
      return;
    }

    if (result?.error) {
      if ("clearForm" in result && result.clearForm) {
        clearLoginForm();
      }
      handleActionError(result);
    }
  };

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const submitDisabled = loading || captchaChecking;

  return (
    <main
      data-login-page="true"
      className="relative isolate flex h-[calc(100dvh-3.75rem)] w-full items-center justify-center overflow-hidden bg-primary px-8 py-3 text-white sm:h-[calc(100dvh-4.5rem)] sm:px-5 sm:py-4"
    >
      <Background />

      <section className="relative z-10 flex max-h-full w-full max-w-[400px] items-center">
        <div
          ref={cardRef}
          className="w-full overflow-hidden rounded-[22px] border border-[#3b5b8a]/70 bg-gradient-to-b from-[#0c2450] to-[#081a38] p-3 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:rounded-[24px] sm:p-[30px]">
          <header className="text-center">
            <h1 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
              Masuk untuk <span className="text-accent">Memilih</span>
            </h1>

            <p className="mt-1.5 text-[11px] leading-relaxed text-blue-100/75 sm:text-xs">
              Gunakan akun kampus{" "}
              <span className="font-semibold text-white">
                @mail.unej.ac.id
              </span>
              <br />
              atau NIM dan password dari panitia.
            </p>
          </header>

          {initialNotice && (
            <div
              role="status"
              className="mx-auto mt-3 w-[88%] rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-center text-[11px] font-medium text-amber-100 sm:w-full sm:text-xs"
            >
              {initialNotice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mx-auto mt-3 w-[88%] rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-2 text-center text-[11px] font-medium text-red-100 sm:w-full sm:text-xs"
            >
              {error}
            </div>
          )}

          <form action={handleGoogle} className="mt-5 flex justify-center">
            <input type="hidden" name="device_id" value={deviceId} />
            <input
              type="hidden"
              name="cf-turnstile-response"
              value={captchaToken ?? ""}
            />

            <button
              type="submit"
              disabled={submitDisabled}
              className="flex h-10 w-[88%] items-center justify-center gap-3 rounded-xl bg-white px-4 text-[11px] font-bold text-slate-900 shadow-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c2450] disabled:cursor-not-allowed disabled:opacity-70 sm:h-11 sm:w-full sm:text-xs"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {loading ? "Menghubungkan..." : "Lanjut dengan Google"}
            </button>
          </form>

          <div className="mx-auto my-3 flex w-[88%] items-center gap-4 sm:my-4 sm:w-full">
            <span className="h-px flex-1 bg-white/15" />
            <span className="text-[11px] font-medium text-blue-100/55">
              atau
            </span>
            <span className="h-px flex-1 bg-white/15" />
          </div>

          <form action={handleManual} className="space-y-3">
            <input type="hidden" name="device_id" value={deviceId} />
            <input
              type="hidden"
              name="cf-turnstile-response"
              value={captchaToken ?? ""}
            />

            <div className="mx-auto w-[88%] space-y-3 sm:w-full">
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-blue-100/55" />

                <input
                  id="nim"
                  name="nim"
                  type="text"
                  inputMode="numeric"
                  autoComplete="username"
                  placeholder="Masukkan NIM"
                  aria-label="NIM"
                  ref={nimRef}
                  onChange={(event) => {
                    sessionStorage.setItem("kpk_login_nim", event.target.value);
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
                      "kpk_login_password",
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
                        action: "login",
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
            <span>Setiap akun hanya dapat login dalam satu perangkat</span>
          </div>
        </div>
      </section>
    </main>
  );
}
