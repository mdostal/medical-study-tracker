/** True when the visitor asked the system for less motion. Always false during SSR. */
export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => unknown };

/**
 * Run a synchronous theme change inside a circular wipe that grows from the control.
 * Falls back to an immediate change when the browser has no View Transitions API
 * or the visitor prefers reduced motion.
 */
export function themeWipe(apply: () => void, origin?: { x: number; y: number }): void {
  const doc = document as ViewTransitionDocument;
  if (reducedMotion() || !doc.startViewTransition) {
    apply();
    return;
  }
  const root = document.documentElement;
  root.style.setProperty("--wipe-x", `${origin?.x ?? innerWidth / 2}px`);
  root.style.setProperty("--wipe-y", `${origin?.y ?? 0}px`);
  doc.startViewTransition(apply);
}

/** Ease-out cubic: fast start, soft landing. */
export const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);
