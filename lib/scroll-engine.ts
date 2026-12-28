"use client";

import Lenis from "lenis";

export const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v));

export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

/** Where v sits between a and b, clamped to 0–1. The unit every beat is written in. */
export const range = (v: number, a: number, b: number): number =>
  clamp((v - a) / (b - a));

export const smoothstep = (t: number): number => t * t * (3 - 2 * t);

export const smootherstep = (t: number): number =>
  t * t * t * (t * (t * 6 - 15) + 10);

export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

export interface PinProgress {
  p: number;
  rect: DOMRect;
  vh: number;
}

/**
 * Progress through a tall section whose child is position: sticky.
 * 0 when the section's top meets the viewport top, 1 when the pinned child is about to unpin.
 */
export function pinProgress(el: HTMLElement): PinProgress {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  return { p: clamp(-rect.top / Math.max(1, rect.height - vh)), rect, vh };
}

type FrameSubscriber = (time: number) => void;

const subscribers = new Set<FrameSubscriber>();
let lenis: Lenis | null = null;

/** Start the single page-wide rAF loop once. Returns a cleanup function. */
export function startScroll(): () => void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.075, smoothWheel: true, wheelMultiplier: 0.85 });
  }

  let raf = 0;
  const loop = (time: number) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
  };
}

export function onFrame(fn: FrameSubscriber): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

/**
 * Run render(p) for one pinned section, only while it's on screen and only when its
 * progress actually moved.
 */
export function drive(
  section: HTMLElement,
  render: (p: number, rect: DOMRect, vh: number) => void,
): () => void {
  let last = -1;
  return onFrame(() => {
    const { p, rect, vh } = pinProgress(section);
    if (rect.bottom < 0 || rect.top > vh) return;
    if (Math.abs(p - last) < 0.00005) return;
    last = p;
    render(p, rect, vh);
  });
}

/** In-page links go through Lenis so they glide instead of jumping. */
export function scrollToTarget(hashOrY: string | number): void {
  const target =
    typeof hashOrY === "number" ? hashOrY : document.querySelector(hashOrY);
  if (target == null) return;
  if (lenis) {
    lenis.scrollTo(target as number | HTMLElement, { duration: 1.6 });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target });
  } else {
    target.scrollIntoView();
  }
}

/**
 * Watches [data-reveal] inside root, keeping elements visible if JS/IO is unavailable.
 * Elements already inside or above the viewport on mount are marked immediately before
 * enabling the .js reveal styles to avoid a flash of hidden content.
 */
export function watchReveals(root: HTMLElement | Document = document): () => void {
  const targets = () =>
    Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));

  if (typeof IntersectionObserver === "undefined") {
    targets().forEach((el) => el.classList.add("is-in"));
    return () => {};
  }

  const vh = window.innerHeight;
  for (const el of targets()) {
    if (el.getBoundingClientRect().top < vh * 0.92) {
      el.classList.add("is-in");
    }
  }
  document.documentElement.classList.add("js");

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );

  const watch = () => {
    for (const el of targets()) io.observe(el);
  };
  watch();

  const observeNode = root instanceof Document ? root.body : root;
  const mo = new MutationObserver(watch);
  mo.observe(observeNode, { childList: true, subtree: true });

  return () => {
    mo.disconnect();
    io.disconnect();
  };
}
