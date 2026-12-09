import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

type Direction = "forward" | "back" | "tab";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Runs a screen change inside a view transition where the browser has them.
 * Everywhere else, and with reduced motion on, the change is applied at once.
 */
export function withTransition(update: () => void, direction: Direction = "forward"): void {
  const start = (document as Document & { startViewTransition?: (callback: () => void) => { finished: Promise<void> } }).startViewTransition;
  if (!start || prefersReducedMotion()) {
    update();
    return;
  }
  const root = document.documentElement;
  root.dataset.nav = direction;
  try {
    const transition = start.call(document, () => flushSync(update));
    void transition.finished.catch(() => undefined).then(() => {
      if (root.dataset.nav === direction) delete root.dataset.nav;
    });
  } catch {
    delete root.dataset.nav;
    update();
  }
}

/** A short buzz on Android. iPhones have no web vibration, so nothing happens there. */
export function buzz(pattern: number | readonly number[]): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(typeof pattern === "number" ? pattern : [...pattern]);
  } catch {
    // Vibration can be blocked by the frame's permissions. The game goes on without it.
  }
}

export const HAPTIC = {
  tap: 8,
  wrong: [12, 60, 12],
  solved: [14, 40, 14, 40, 30],
  missed: 40,
} as const;

/** Counts up to a number the first time it is shown. With reduced motion on, the number is just there. */
export function useCountUp(target: number, ms = 700): number {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion() || target <= 0) {
      setShown(target);
      return;
    }
    let frame = 0;
    const from = Math.max(0, target - 12);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (target - from) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return shown;
}
