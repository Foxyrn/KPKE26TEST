"use client";

import { useEffect, useRef, useState } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { googleLogin } from "@/actions/auth-google";
import { clientLogin } from "@/actions/auth";
import Background from "@/components/Background";

type Mode = "google" | "manual";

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
  const [mode, setMode] = useState<Mode>("google");
  const [deviceId, setDeviceId] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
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

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    resetCaptcha();
  };

  const handleGoogle = async (formData: FormData) => {
    if (!deviceId) {
      setError("Perangkat belum siap. Tunggu sebentar.");
      return;
    }
    if (!captchaToken) {
      setError("Selesaikan verifikasi captcha.");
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
      setError("Selesaikan verifikasi captcha.");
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

  const captcha = siteKey ? (
    <div className="flex justify-center">
      <Turnstile
        ref={turnstileRef}
        siteKey={siteKey}
        options={{ action: mode === "manual" ? "manual-login" : "google-login", theme: "dark" }}
        onSuccess={(token) => setCaptchaToken(token)}
        onExpire={() => setCaptchaToken(null)}
        onError={() => setError("Captcha gagal dimuat. Muat ulang halaman.")}
      />
    </div>
  ) : (
    <p className="text-center text-xs text-red-200">
      Captcha belum dikonfigurasi.
    </p>
  );

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden bg-primary px-4 py-10 sm:px-6 sm:py-16">
      <Background blur />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-md sm:p-8">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent sm:text-xs">
            Komisi Pemilihan Ketua Himpunan Mahasiswa Elektro
          </p>
          <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
            Masuk untuk <span className="text-accent">memilih</span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-blue-100/75 sm:text-sm">
            Gunakan akun kampus{" "}
            <span className="font-semibold text-white">@mail.unej.ac.id</span>{" "}
            atau NIM dan password dari panitia.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-center text-xs font-semibold text-red-100 sm:text-sm"
          >
            {error}
          </div>
        )}

        {mode === "google" ? (
          <form action={handleGoogle} className="mt-6 space-y-4">
            <input type="hidden" name="device_id" value={deviceId} />
            <button
              type="submit"
              disabled={loading || !deviceId || !captchaToken}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {loading ? "Menghubungkan..." : "Lanjut dengan Google"}
            </button>

            {captcha}

            <p className="text-center text-[11px] text-blue-100/55">
              {deviceId ? "Perangkat siap." : "Menyiapkan perangkat..."}
            </p>

            <div className="border-t border-white/10 pt-4 text-center">
              <button
                type="button"
                onClick={() => switchMode("manual")}
                className="text-xs font-semibold text-blue-100/70 underline-offset-4 transition hover:text-accent hover:underline sm:text-sm"
              >
                Masuk dengan NIM & password
              </button>
            </div>
          </form>
        ) : (
          <form action={handleManual} className="mt-6 space-y-4">
            <input type="hidden" name="device_id" value={deviceId} />

            <div>
              <label
                htmlFor="nim"
                className="mb-1 block text-xs font-semibold text-blue-100/80"
              >
                NIM
              </label>
              <input
                id="nim"
                name="nim"
                type="text"
                inputMode="numeric"
                autoComplete="username"
                placeholder="NIM"
                required
                className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-blue-100/40 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-xs font-semibold text-blue-100/80"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Password"
                  required
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 pr-11 text-sm text-white placeholder:text-blue-100/40 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-blue-100/60 transition hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {captcha}

            <button
              type="submit"
              disabled={loading || !deviceId || !captchaToken}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-primary shadow-lg transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Memproses..." : "Masuk"}
            </button>

            <div className="border-t border-white/10 pt-4 text-center">
              <button
                type="button"
                onClick={() => switchMode("google")}
                className="text-xs font-semibold text-blue-100/70 underline-offset-4 transition hover:text-accent hover:underline sm:text-sm"
              >
                Kembali ke Google
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-blue-100/50">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Dilindungi captcha, fingerprint perangkat, dan 1 NIM 1 suara.</span>
        </div>
      </div>
    </main>
  );
}
