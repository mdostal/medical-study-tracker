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

  // The kit reads the page through bare globals, so each test builds the few it touches.
  const page = (opts: { reduce?: boolean; motion?: string; viewTransition?: ReturnType<typeof vi.fn> } = {}) => {
    const classes = new Set<string>();
    const animate = vi.fn();
    vi.stubGlobal("matchMedia", () => ({ matches: Boolean(opts.reduce) }));
    vi.stubGlobal("innerWidth", 1000);
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("document", {
      startViewTransition: opts.viewTransition,
      documentElement: {
        dataset: opts.motion ? { motion: opts.motion } : {},
        classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
        animate,
      },
    });
    return { classes, animate };
  };
  const finishedTransition = (update: () => void) => {
    update();
    return { ready: Promise.resolve(), finished: Promise.resolve() };
  };

  it("applies the theme at once when the visitor prefers reduced motion", () => {
    const startViewTransition = vi.fn(finishedTransition);
    page({ reduce: true, viewTransition: startViewTransition });
    const apply = vi.fn();
    themeWipe(apply);
    expect(apply).toHaveBeenCalledOnce();
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it('applies the theme at once under <html data-motion="reduce"> even when the OS allows motion', () => {
    const startViewTransition = vi.fn(finishedTransition);
    page({ motion: "reduce", viewTransition: startViewTransition });
    const apply = vi.fn();
    themeWipe(apply);
    expect(apply).toHaveBeenCalledOnce();
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("applies the theme at once when View Transitions are unavailable", () => {
    page();
    const apply = vi.fn();
    themeWipe(apply);
    expect(apply).toHaveBeenCalledOnce();
  });

  it("runs the update inside a view transition and spreads a circle from the control's position", async () => {
    const startViewTransition = vi.fn(finishedTransition);
    const { classes, animate } = page({ viewTransition: startViewTransition });
    const apply = vi.fn(() => expect(classes.has("mk-wiping")).toBe(true));
    themeWipe(apply, { x: 12, y: 34 });
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    await Promise.resolve();
    await Promise.resolve();
    expect(animate).toHaveBeenCalledOnce();
    expect((animate.mock.calls[0][0] as { clipPath: string[] }).clipPath[0]).toBe("circle(0px at 12px 34px)");
    await Promise.resolve();
    await Promise.resolve();
    expect(classes.has("mk-wiping")).toBe(false);
  });
});
