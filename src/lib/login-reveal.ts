import { REVEAL_MS, startIntro } from "@/lib/intro-stage";
import { motionScale, prefersReducedMotion } from "@/lib/motion";

const PERSPECTIVE = "perspective(1400px)";
const SPLIT_EASE = "cubic-bezier(0.65, 0, 0.2, 1)";

function makeHalf(
  card: HTMLElement,
  rect: DOMRect,
  side: "left" | "right",
): HTMLElement {
  const wrap = document.createElement("div");
  Object.assign(wrap.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    zIndex: "1100",
    pointerEvents: "none",
    clipPath: side === "left" ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)",
    transformOrigin: side === "left" ? "left center" : "right center",
    willChange: "transform, opacity",
  });
  wrap.setAttribute("aria-hidden", "true");

  const clone = card.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("iframe, script").forEach((node) => node.remove());
  const sourceInputs = card.querySelectorAll("input");
  clone.querySelectorAll("input").forEach((input, index) => {
    input.value = sourceInputs[index]?.value ?? "";
    input.removeAttribute("name");
  });
  clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  Object.assign(clone.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    margin: "0",
    visibility: "visible",
  });

  wrap.appendChild(clone);
  document.body.appendChild(wrap);
  return wrap;
}

function makeSeam(rect: DOMRect): HTMLElement {
  const seam = document.createElement("div");
  Object.assign(seam.style, {
    position: "fixed",
    left: `${rect.left + rect.width / 2 - 1}px`,
    top: `${rect.top - 6}px`,
    width: "2px",
    height: `${rect.height + 12}px`,
    zIndex: "1200",
    pointerEvents: "none",
    opacity: "0",
    background: "var(--color-accent, #facc15)",
    boxShadow:
      "0 0 18px 4px rgba(250, 204, 21, 0.8), 0 0 60px 14px rgba(250, 204, 21, 0.35)",
  });
  seam.setAttribute("aria-hidden", "true");
  document.body.appendChild(seam);
  return seam;
}

// Kartu login terbelah dua di tengah, kedua belahannya bergeser keluar, dan
// video intro terungkap lewat celahnya. Resolve saat animasi selesai.
export async function playLoginReveal(
  card: HTMLElement | null,
  withIntro: boolean,
): Promise<void> {
  const scale = motionScale();

  if (!card || prefersReducedMotion()) {
    if (withIntro) startIntro("fade");
    return;
  }

  if (!withIntro) {
    // Tidak ada intro: kartu cukup memudar halus sebelum pindah halaman.
    const fade = card.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(1.04)" },
      ],
      { duration: 420 * scale, easing: "ease-out", fill: "forwards" },
    );
    await fade.finished.catch(() => undefined);
    return;
  }

  const rect = card.getBoundingClientRect();
  const left = makeHalf(card, rect, "left");
  const right = makeHalf(card, rect, "right");
  const seam = makeSeam(rect);
  card.style.visibility = "hidden";

  const duration = REVEAL_MS * scale;
  const distance = Math.max(window.innerWidth * 0.5, rect.width);
  const at = (x: number, rotate: number, shrink: number) =>
    `${PERSPECTIVE} translateX(${x}px) rotateY(${rotate}deg) scale(${shrink})`;

  left.animate(
    [
      { transform: at(0, 0, 1), opacity: 1 },
      { transform: at(0, 0, 1), opacity: 1, offset: 0.16 },
      { opacity: 1, offset: 0.7 },
      { transform: at(-distance, 38, 0.96), opacity: 0 },
    ],
    { duration, easing: SPLIT_EASE, fill: "forwards" },
  );
  right.animate(
    [
      { transform: at(0, 0, 1), opacity: 1 },
      { transform: at(0, 0, 1), opacity: 1, offset: 0.16 },
      { opacity: 1, offset: 0.7 },
      { transform: at(distance, -38, 0.96), opacity: 0 },
    ],
    { duration, easing: SPLIT_EASE, fill: "forwards" },
  );
  seam.animate(
    [
      { opacity: 0, transform: "scaleY(0.4)" },
      { opacity: 1, transform: "scaleY(1.08)", offset: 0.14 },
      { opacity: 1, transform: "scaleY(1.08)", offset: 0.3 },
      { opacity: 0, transform: "scaleY(1.25)" },
    ],
    { duration: duration * 0.75, easing: "ease-out", fill: "forwards" },
  );

  startIntro("reveal");

  await new Promise<void>((resolve) => window.setTimeout(resolve, duration));

  left.remove();
  right.remove();
  seam.remove();
}
