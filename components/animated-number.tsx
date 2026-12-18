"use client";

import { useEffect, useRef, useState } from "react";
import { easeOut, reducedMotion } from "@/lib/motion";

/**
 * Rolls a figure to its new value. Assistive technology reads the final value only;
 * the moving digits are hidden from it. Reduced motion sets the value immediately.
 */
export function AnimatedNumber({ value, format, duration = 520 }: {
  value: number;
  format: (value: number) => string;
  duration?: number;
}) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value || reducedMotion()) {
      from.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const current = start + (value - start) * easeOut(t);
      from.current = current;
      setShown(current);
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden className="tabular-nums">{format(Math.round(shown))}</span>
    </>
  );
}
