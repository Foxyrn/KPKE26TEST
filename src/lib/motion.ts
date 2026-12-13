declare global {
  interface Window {
    // Hanya dev: window.__KPK_MOTION_SCALE = 4 memperlambat transisi login 4x.
    __KPK_MOTION_SCALE?: number;
  }
}

export function motionScale(): number {
  if (typeof window === "undefined" || process.env.NODE_ENV === "production") {
    return 1;
  }
  const value = window.__KPK_MOTION_SCALE;
  return typeof value === "number" && value >= 1 && value <= 20 ? value : 1;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
