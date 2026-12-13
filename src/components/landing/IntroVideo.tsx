"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Play, Volume2, X } from "lucide-react";
import { markIntroSeen } from "@/actions/intro";

const VIDEO_LANDSCAPE = "/videos/kpk-intro-landscape.mp4";
const VIDEO_PORTRAIT = "/videos/kpk-intro-portrait.mp4";

const DOOR_DELAY_MS = 250; // jeda singkat setelah video mulai, lalu pintu terbuka
const DOOR_MS = 1500; // lama daun pintu mengayun terbuka
const DOOR_ANGLE_DEG = 105; // lewat 90 agar daun pintu benar-benar hilang dari layar
const ZOOM_FROM = 1.45; // video mulai dari zoom dekat lalu mundur ke 1
const ZOOM_MS = 2400;
const DOOR_EASE = "cubic-bezier(0.7, 0, 0.2, 1)";
const GLOW_OFF_AFTER_MS = DOOR_DELAY_MS + Math.round(DOOR_MS * 0.55); // cahaya mulai padam di tengah bukaan
const DOORS_GONE_AFTER_MS = DOOR_DELAY_MS + DOOR_MS + 150;
const EXIT_MS = 900; // crossfade keluar ke halaman utama
const EXIT_LEAD_S = 0.7; // mulai keluar sebelum video benar-benar selesai
const CHROME_DELAY_MS = 900; // tombol muncul setelah video mulai terasa
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

type Playback = "loading" | "playing" | "muted" | "blocked";

// Dipilih sekali per muat halaman: portrait untuk layar tegak (HP), landscape
// untuk layar lebar (laptop). Di-cache agar rotasi layar tidak mengganti video
// dan mengulang pemutaran.
let chosenSource: string | null = null;

function getClientSource(): string {
  chosenSource ??= window.matchMedia("(orientation: portrait)").matches
    ? VIDEO_PORTRAIT
    : VIDEO_LANDSCAPE;
  return chosenSource;
}

function getServerSource(): null {
  return null;
}

function subscribeNever(): () => void {
  return () => {};
}

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotion(): boolean {
  return window.matchMedia(REDUCED_QUERY).matches;
}

function getReducedMotionServer(): boolean {
  return false;
}

// Suara mengecil halus saat intro ditutup (iOS mengabaikan volume; tidak masalah).
function fadeOutAudio(video: HTMLVideoElement, durationMs: number): void {
  if (video.muted || video.paused) return;
  const from = video.volume;
  const startedAt = performance.now();

  const step = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - startedAt) / durationMs));
    video.volume = Math.min(1, Math.max(0, from * (1 - progress)));
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      video.pause();
    }
  };
  requestAnimationFrame(step);
}

export default function IntroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  const goneTimerRef = useRef<number | null>(null);
  const src = useSyncExternalStore(
    subscribeNever,
    getClientSource,
    getServerSource,
  );
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotionServer,
  );
  const [playback, setPlayback] = useState<Playback>("loading");
  const [started, setStarted] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(false);
  const [doorsGone, setDoorsGone] = useState(false);
  const [glowOff, setGlowOff] = useState(false);
  const [closing, setClosing] = useState(false);
  const [gone, setGone] = useState(false);

  const exitMs = reduced ? 250 : EXIT_MS;

  const close = useCallback(
    (markSeen: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (markSeen) void markIntroSeen();

      const video = videoRef.current;
      if (video) fadeOutAudio(video, exitMs * 0.8);

      setClosing(true);
      goneTimerRef.current = window.setTimeout(() => setGone(true), exitMs);
    },
    [exitMs],
  );

  useEffect(() => {
    return () => {
      if (goneTimerRef.current !== null) {
        window.clearTimeout(goneTimerRef.current);
      }
    };
  }, []);

  // Lepas daun pintu dari DOM setelah selesai terbuka agar tidak membebani render.
  useEffect(() => {
    if (!started) return;
    const doorsTimer = window.setTimeout(
      () => setDoorsGone(true),
      DOORS_GONE_AFTER_MS,
    );
    const glowTimer = window.setTimeout(() => setGlowOff(true), GLOW_OFF_AFTER_MS);
    return () => {
      window.clearTimeout(doorsTimer);
      window.clearTimeout(glowTimer);
    };
  }, [started]);

  // Tombol muncul perlahan, bukan langsung menempel di layar.
  useEffect(() => {
    const timer = window.setTimeout(() => setChromeVisible(true), CHROME_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Kunci scroll selama intro tampil.
  useEffect(() => {
    if (gone) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [gone]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Putar dengan suara; jika autoplay bersuara ditolak browser, putar tanpa suara;
  // jika itu pun ditolak (mis. mode hemat daya iOS), minta ketukan pengguna.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      setPlayback("muted");
      video.play().catch(() => setPlayback("blocked"));
    });
  }, [src]);

  const enableSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setPlayback("playing");
  };

  const startManually = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video
      .play()
      .then(() => setPlayback("playing"))
      .catch(() => setPlayback("blocked"));
  };

  // Transisi keluar dimulai sedikit sebelum video habis agar crossfade terasa mulus.
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    if (video.duration - video.currentTime <= EXIT_LEAD_S) close(true);
  };

  if (gone) return null;

  const chromeStyle = {
    opacity: chromeVisible && !closing ? 1 : 0,
    transition: `opacity 600ms ${EASE}`,
    top: "max(1rem, env(safe-area-inset-top))",
  } as const;

  const doorBase = {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: "50%",
    backfaceVisibility: "hidden",
    willChange: "transform",
    transition: reduced
      ? "opacity 300ms ease-out"
      : `transform ${DOOR_MS}ms ${DOOR_EASE} ${DOOR_DELAY_MS}ms`,
    opacity: reduced && started ? 0 : 1,
  } as const;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video pembuka KPK 2026"
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black"
      style={{
        opacity: closing ? 0 : 1,
        transition: `opacity ${exitMs}ms ${EASE}`,
        pointerEvents: closing ? "none" : "auto",
        perspective: "1600px",
      }}
    >
      {src && (
        <video
          ref={videoRef}
          src={src}
          playsInline
          preload="auto"
          disablePictureInPicture
          className="h-full w-full object-contain"
          style={{
            transform: reduced
              ? "none"
              : closing
                ? "scale(1.05)"
                : started
                  ? "scale(1)"
                  : `scale(${ZOOM_FROM})`,
            transition: reduced
              ? "none"
              : closing
                ? `transform ${exitMs}ms ${EASE}`
                : `transform ${ZOOM_MS}ms ${EASE} ${DOOR_DELAY_MS}ms`,
            willChange: "transform",
          }}
          onPlaying={() => {
            setStarted(true);
            setPlayback((current) =>
              current === "muted" ? current : "playing",
            );
          }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => close(true)}
          // Gagal memuat: tutup tanpa menandai sudah ditonton, coba lagi login berikutnya.
          onError={() => close(false)}
        />
      )}

      {!doorsGone && !reduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 24% 80% at 50% 50%, rgba(250, 204, 21, 0.6), rgba(250, 204, 21, 0.14) 50%, transparent 78%)",
            mixBlendMode: "screen",
            opacity: started && !glowOff ? 1 : 0,
            transition: glowOff
              ? `opacity 1400ms ${EASE}`
              : `opacity 600ms ease-out ${DOOR_DELAY_MS}ms`,
          }}
        />
      )}

      {!doorsGone && (
        <>
          <div
            aria-hidden="true"
            style={{
              ...doorBase,
              left: 0,
              transformOrigin: "left center",
              transform:
                !reduced && started
                  ? `rotateY(${DOOR_ANGLE_DEG}deg)`
                  : "rotateY(0deg)",
              background:
                "repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0 1px, transparent 1px 56px), linear-gradient(90deg, #040b1f 0%, #0c2358 60%, #174299 100%)",
              boxShadow:
                "inset -2px 0 0 var(--color-accent), inset -40px 0 70px -30px rgba(250, 204, 21, 0.35)",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              ...doorBase,
              right: 0,
              transformOrigin: "right center",
              transform:
                !reduced && started
                  ? `rotateY(-${DOOR_ANGLE_DEG}deg)`
                  : "rotateY(0deg)",
              background:
                "repeating-linear-gradient(270deg, rgba(255,255,255,0.045) 0 1px, transparent 1px 56px), linear-gradient(270deg, #040b1f 0%, #0c2358 60%, #174299 100%)",
              boxShadow:
                "inset 2px 0 0 var(--color-accent), inset 40px 0 70px -30px rgba(250, 204, 21, 0.35)",
            }}
          />
        </>
      )}

      {!started && playback !== "blocked" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-accent"
        />
      )}

      {playback === "blocked" && (
        <button
          type="button"
          onClick={startManually}
          className="absolute inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-primary shadow-lg"
        >
          <Play className="h-4 w-4" />
          Putar intro
        </button>
      )}

      {playback === "muted" && (
        <button
          type="button"
          onClick={enableSound}
          className="absolute left-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm"
          style={chromeStyle}
        >
          <Volume2 className="h-4 w-4" />
          Nyalakan suara
        </button>
      )}

      <button
        type="button"
        onClick={() => close(true)}
        className="absolute right-4 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm"
        style={chromeStyle}
      >
        Lewati
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
