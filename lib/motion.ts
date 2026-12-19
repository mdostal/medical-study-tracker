import { themeWipe as kitThemeWipe } from "./motion-kit.js";

/** True when the visitor asked the system for less motion. Always false during SSR. */
export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Run a synchronous theme change inside the dostal-tools motion kit's wipe: the new theme spreads from
 * the control. `origin` is where it starts (the pointer, or the focused button for keyboard users).
 * Falls back to an immediate change when the browser has no View Transitions API, when the visitor
 * prefers reduced motion, or when <html data-motion="reduce"> is set.
 */
export function themeWipe(apply: () => void, origin?: { x: number; y: number }): void {
  void kitThemeWipe(apply, { from: origin });
}

/** Ease-out cubic: fast start, soft landing. */
export const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);
