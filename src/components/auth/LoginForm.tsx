"use client";

import { useEffect, useRef, useState } from "react";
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
import Background from "@/components/Background";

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

export default function LoginForm({ initialError = "" }: { initialError?: string }) {
  const [deviceId, setDeviceId] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const turnstileRef = useRef<TurnstileInstance | null>(null);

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

  const resetCaptcha = () => {
    turnstileRef.current?.reset();
    setCaptchaToken(null);
  };

  const handleGoogle = async (formData: FormData) => {
    if (!deviceId) {
      setError("Perangkat belum siap. Tunggu sebentar.");
      return;
    }
    if (!captchaToken) {
      setError("Selesaikan verifikasi captcha di bawah terlebih dahulu.");
      return;
    }

    formData.set("device_id", deviceId);
    formData.set("cf-turnstile-response", captchaToken);
    setError("");
    setLoading(true);

    const result = await googleLogin(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
      resetCaptcha();
    }
  };

  const handleManual = async (formData: FormData) => {
    if (!deviceId) {
      setError("Perangkat belum siap. Tunggu sebentar.");
      return;
    }
    if (!captchaToken) {
      setError("Selesaikan verifikasi captcha terlebih dahulu.");
      return;
    }

    formData.set("device_id", deviceId);
    formData.set("cf-turnstile-response", captchaToken);
    setError("");
    setLoading(true);

    const result = await clientLogin(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
      resetCaptcha();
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
              Masuk untuk <span className="text-accent">Memilih</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-blue-100/75 sm:text-base">
              Gunakan akun kampus{" "}
              <span className="font-semibold text-white">@mail.unej.ac.id</span>
              <br />
              atau NIM dan password dari panitia.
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

          <form action={handleGoogle} className="mt-6">
            <input type="hidden" name="device_id" value={deviceId} />
            <input
              type="hidden"
              name="cf-turnstile-response"
              value={captchaToken ?? ""}
            />
            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-4 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c2450] disabled:cursor-not-allowed disabled:opacity-70 sm:h-14 sm:text-base"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {loading ? "Menghubungkan..." : "Lanjut dengan Google"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <span className="h-px flex-1 bg-white/15" />
            <span className="text-xs font-medium text-blue-100/55">atau</span>
            <span className="h-px flex-1 bg-white/15" />
          </div>

          <form action={handleManual} className="space-y-4">
            <input type="hidden" name="device_id" value={deviceId} />
            <input
              type="hidden"
              name="cf-turnstile-response"
              value={captchaToken ?? ""}
            />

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
                        action: "login",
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

          <div className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-blue-100/60">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Dilindungi captcha dan 1 NIM 1 suara.</span>
          </div>
        </div>
      </section>
    </main>
  );
}
