import { afterEach, describe, expect, it, vi } from "vitest";
import { easeOut, reducedMotion, themeWipe } from "../motion";

describe("motion helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("eases from 0 to 1 and never overshoots", () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
    expect(easeOut(0.99)).toBeLessThanOrEqual(1);
  });

  it("is not reduced during server rendering", () => {
    expect(reducedMotion()).toBe(false);
  });

  it("reads the system preference", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    expect(reducedMotion()).toBe(true);
  });

  it("applies the theme at once when the visitor prefers reduced motion", () => {
    const startViewTransition = vi.fn();
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal("document", { startViewTransition, documentElement: { style: { setProperty: vi.fn() } } });
    const apply = vi.fn();
    themeWipe(apply);
    expect(apply).toHaveBeenCalledOnce();
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("applies the theme at once when View Transitions are unavailable", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal("document", { documentElement: { style: { setProperty: vi.fn() } } });
    const apply = vi.fn();
    themeWipe(apply);
    expect(apply).toHaveBeenCalledOnce();
  });

  it("runs the update inside a view transition from the control's position", () => {
    const setProperty = vi.fn();
    const startViewTransition = vi.fn((update: () => void) => update());
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal("innerWidth", 1000);
    vi.stubGlobal("document", { startViewTransition, documentElement: { style: { setProperty } } });
    const apply = vi.fn();
    themeWipe(apply, { x: 12, y: 34 });
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    expect(setProperty).toHaveBeenCalledWith("--wipe-x", "12px");
    expect(setProperty).toHaveBeenCalledWith("--wipe-y", "34px");
  });
});
