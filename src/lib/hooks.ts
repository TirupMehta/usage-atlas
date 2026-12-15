import { useEffect, useRef, useState } from "react";

/** Reveal once when the element enters the viewport. IntersectionObserver only, never scroll listeners. */
export function useReveal<T extends HTMLElement = HTMLDivElement>(threshold = 0.18) {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return { ref, shown };
}

const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Animate a number from 0 to target once `run` flips true. */
export function useCountUp(target: number, run: boolean, duration = 1100) {
  const [value, setValue] = useState(0);
  const started = useRef(false);
  const rafRef = useRef(0);
  const canAnimate =
    typeof requestAnimationFrame !== "undefined" &&
    typeof window !== "undefined" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const finishForPrint = () => {
      cancelAnimationFrame(rafRef.current);
      setValue(target);
    };
    window.addEventListener("beforeprint", finishForPrint);
    return () => window.removeEventListener("beforeprint", finishForPrint);
  }, [target]);

  const prevTarget = useRef(target);

  useEffect(() => {
    if (!run || !canAnimate) return;
    if (started.current) {
      if (prevTarget.current !== target) {
        prevTarget.current = target;
        setValue(target);
      }
      return;
    }
    started.current = true;
    prevTarget.current = target;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setValue(target * easeOutExpo(p));
      if (p < 1) raf = rafRef.current = requestAnimationFrame(tick);
    };
    raf = rafRef.current = requestAnimationFrame(tick);
    /* Keep rafRef pointing at the live frame so beforeprint/cleanup cancel the loop. */
    return () => cancelAnimationFrame(raf);
  }, [run, target, duration, canAnimate]);

  if (!run) return 0;
  return canAnimate ? value : target;
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

/**
 * Reveal each word as it crosses a trigger line. Every word owns an observer,
 * so there is no scroll listener and no continuous animation frame loop.
 */
export function useWordReveal(wordCount: number) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const reduced =
    typeof IntersectionObserver === "undefined" ||
    (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [lit, setLit] = useState(() => (wordCount === 0 || reduced ? wordCount : 0));

  useEffect(() => {
    const el = ref.current;
    if (!el || wordCount === 0 || reduced) return;

    const words = Array.from(el.querySelectorAll<HTMLElement>("[data-word]"));
    if (words.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = words.indexOf(entry.target as HTMLElement);
          if (index >= 0) setLit((current) => Math.max(current, index + 1));
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -42% 0px", threshold: 0.01 },
    );
    words.forEach((word) => io.observe(word));
    return () => io.disconnect();
  }, [wordCount, reduced]);

  return { ref, lit };
}
