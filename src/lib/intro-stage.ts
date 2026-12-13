// Status global pemutar intro. Pemutarnya hidup di layout sehingga video terus
// berjalan saat halaman berpindah dari /login ke /.

export type IntroMode = "reveal" | "fade";
export type IntroStage = { active: boolean; mode: IntroMode };

// Lama kartu login terbelah dan video terungkap. Dipakai bersama oleh
// login-reveal.ts (animasi belahan kartu) dan IntroPlayer (celah yang melebar).
export const REVEAL_MS = 1400;

const SERVER_STAGE: IntroStage = { active: false, mode: "fade" };
let stage: IntroStage = SERVER_STAGE;
const listeners = new Set<() => void>();

function emit(next: IntroStage): void {
  stage = next;
  listeners.forEach((listener) => listener());
}

export function subscribeIntro(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getIntroStage(): IntroStage {
  return stage;
}

export function getServerIntroStage(): IntroStage {
  return SERVER_STAGE;
}

// false bila intro sudah berjalan (mis. dimulai dari halaman login).
export function startIntro(mode: IntroMode): boolean {
  if (stage.active) return false;
  emit({ active: true, mode });
  return true;
}

export function endIntro(): void {
  if (stage.active) emit({ active: false, mode: stage.mode });
}
