"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Play, Volume2, X } from "lucide-react";
import { markIntroSeen } from "@/actions/intro";
import {
  endIntro,
  getIntroStage,
  getServerIntroStage,
  REVEAL_MS,
  subscribeIntro,
  type IntroMode,
} from "@/lib/intro-stage";
import { motionScale } from "@/lib/motion";

const VIDEO_LANDSCAPE = "/videos/kpk-intro-landscape.mp4";
const VIDEO_PORTRAIT = "/videos/kpk-intro-portrait.mp4";

const FADE_IN_MS = 700; // mode fade: intro muncul perlahan (login Google / akses langsung)
const SETTLE_MS = 1800; // video mundur dari zoom dekat ke ukuran normal
const EXIT_MS = 900; // crossfade keluar ke halaman utama
const EXIT_LEAD_S = 0.7; // mulai keluar sebelum video benar-benar selesai
const CHROME_DELAY_MS = 900; // tombol muncul setelah video terasa mulai
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const REVEAL_EASE = "cubic-bezier(0.55, 0, 0.1, 1)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

// Cara mengisi layar bila proporsi jendela berbeda dari proporsi video
// (mis. browser tidak full screen). Selisih kecil selalu diisi dengan memperbesar
// video sedikit (terpotong tidak terasa); selisih besar diisi sesuai FILL_MODE:
// - "blur": video tetap utuh, sisi kosong diisi salinan video yang diburamkan.
// - "cover": video diperbesar memenuhi layar, tepinya terpotong.
const FILL_MODE: "blur" | "cover" = "blur";
const COVER_TOLERANCE = 0.05; // selisih proporsi yang masih aman diisi dengan "cover"
const LANDSCAPE_ASPECT = 1980 / 1080;
const PORTRAIT_ASPECT = 1080 / 1980;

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

function getServerSource(): string {
  return VIDEO_LANDSCAPE;
}

function subscribeNever(): () => void {
  return () => {};
}

function subscribeResize(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function getViewportAspect(): number {
  return Math.round((window.innerWidth / window.innerHeight) * 1000) / 1000;
}

function getServerViewportAspect(): number {
  return LANDSCAPE_ASPECT;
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

export default function IntroPlayer() {
  const stage = useSyncExternalStore(
    subscribeIntro,
    getIntroStage,
    getServerIntroStage,
  );
  return stage.active ? <IntroSurface mode={stage.mode} /> : null;
}

function IntroSurface({ mode }: { mode: IntroMode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fillRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  const endTimerRef = useRef<number | null>(null);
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
  const viewportAspect = useSyncExternalStore(
    subscribeResize,
    getViewportAspect,
    getServerViewportAspect,
  );
  const [playback, setPlayback] = useState<Playback>("loading");
  const [started, setStarted] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  const exitMs = reduced ? 250 : EXIT_MS;

  // Selisih proporsi layar dan video menentukan cara mengisi layar penuh.
  const videoAspect = src === VIDEO_PORTRAIT ? PORTRAIT_ASPECT : LANDSCAPE_ASPECT;
  const mismatch = Math.abs(viewportAspect - videoAspect) / videoAspect;
  const coverMain = FILL_MODE === "cover" || mismatch <= COVER_TOLERANCE;
  const showFill = !coverMain;

  // Animasi masuk dimulai sebelum paint pertama agar tidak ada kedipan layar hitam.
  // reveal: celah vertikal di tengah melebar sampai penuh, mengikuti kartu yang terbelah.
  // fade: muncul perlahan dari hitam.
  useLayoutEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video || reduced) return;

    const scale = motionScale();
    if (mode === "reveal") {
      container.animate(
        [
          { clipPath: "inset(0 50% 0 50%)" },
          { clipPath: "inset(0 50% 0 50%)", offset: 0.1 },
          { clipPath: "inset(0 0% 0 0%)" },
        ],
        { duration: REVEAL_MS * scale, easing: REVEAL_EASE },
      );
    } else {
      container.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: FADE_IN_MS * scale,
        easing: EASE,
      });
    }
    video.animate(
      [
        { transform: `scale(${mode === "reveal" ? 1.25 : 1.12})` },
        { transform: "scale(1)" },
      ],
      { duration: SETTLE_MS * scale, easing: EASE },
    );
  }, [mode, reduced]);

  const close = useCallback(
    (markSeen: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (markSeen) void markIntroSeen();

      const video = videoRef.current;
      if (video) fadeOutAudio(video, exitMs * 0.8);

      setClosing(true);
      endTimerRef.current = window.setTimeout(endIntro, exitMs);
    },
    [exitMs],
  );

  useEffect(() => {
    return () => {
      if (endTimerRef.current !== null) {
        window.clearTimeout(endTimerRef.current);
      }
    };
  }, []);

  // Tombol muncul perlahan, bukan langsung menempel di layar.
  useEffect(() => {
    const timer = window.setTimeout(
      () => setChromeVisible(true),
      CHROME_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, []);

  // Kunci scroll selama intro tampil.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Salinan video pengisi mengikuti video utama (waktu, putar, jeda).
  useEffect(() => {
    const main = videoRef.current;
    const fill = fillRef.current;
    if (!showFill || !main || !fill) return;

    const align = () => {
      if (Math.abs(fill.currentTime - main.currentTime) > 0.25) {
        fill.currentTime = main.currentTime;
      }
    };
    const sync = () => {
      align();
      if (main.paused) {
        fill.pause();
      } else {
        void fill.play().catch(() => undefined);
      }
    };

    sync();
    fill.addEventListener("loadedmetadata", sync);
    main.addEventListener("timeupdate", align);
    main.addEventListener("seeked", align);
    main.addEventListener("play", sync);
    main.addEventListener("pause", sync);
    return () => {
      fill.removeEventListener("loadedmetadata", sync);
      main.removeEventListener("timeupdate", align);
      main.removeEventListener("seeked", align);
      main.removeEventListener("play", sync);
      main.removeEventListener("pause", sync);
    };
  }, [showFill]);

  // Putar dengan suara; jika autoplay bersuara ditolak browser, putar tanpa suara;
  // jika itu pun ditolak (mis. mode hemat daya iOS), minta ketukan pengguna.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      setPlayback("muted");
      video.play().catch(() => setPlayback("blocked"));
    });
  }, []);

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

  const chromeStyle = {
    opacity: chromeVisible && !closing ? 1 : 0,
    transition: `opacity 600ms ${EASE}`,
    top: "max(1rem, env(safe-area-inset-top))",
  } as const;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Video pembuka KPK 2026"
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black"
      style={{
        opacity: closing ? 0 : 1,
        transition: `opacity ${exitMs}ms ${EASE}`,
        pointerEvents: closing ? "none" : "auto",
      }}
    >
      {showFill && (
        <video
          ref={fillRef}
          src={src}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            filter: "blur(28px) brightness(0.6) saturate(1.15)",
            transform: "scale(1.15)",
          }}
        />
      )}

      <video
        ref={videoRef}
        src={src}
        playsInline
        preload="auto"
        disablePictureInPicture
        className={`relative h-full w-full ${
          coverMain ? "object-cover" : "object-contain"
        }`}
        style={{
          transform: closing && !reduced ? "scale(1.05)" : "scale(1)",
          transition: closing && !reduced ? `transform ${exitMs}ms ${EASE}` : "none",
          willChange: "transform",
        }}
        onPlaying={() => {
          setStarted(true);
          setPlayback((current) => (current === "muted" ? current : "playing"));
        }}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => close(true)}
        // Gagal memuat: tutup tanpa menandai sudah ditonton, coba lagi login berikutnya.
        onError={() => close(false)}
      />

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
