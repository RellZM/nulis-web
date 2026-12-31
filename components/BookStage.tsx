"use client";

import {
  type MouseEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import NulisLogoAnimation from "@/components/NulisLogoAnimation";
import type { Locale, SiteContent } from "@/lib/content";
import {
  drive,
  lerp,
  range,
  scrollToTarget,
  smootherstep,
} from "@/lib/scroll-engine";
import { SITE_CONFIG } from "@/lib/site";
import {
  applyOutlines,
  blitStageToCanvas,
  composeHierarchy,
  createStage,
  decodeAtlasPart,
  drawProjectedShadow,
  drawVolumeInverse,
  makeLight,
  mul3,
  mulVec3,
  packRgba,
  rotAxis,
  type ImageLike,
  type Light,
  type PixelStage,
  type RigMeta,
  type RigPartState,
  type VolumeInstance,
  type VoxelVolume,
} from "@/lib/sprite-stack/runtime";

// Non-overlapping scroll choreography across the unified 580svh stage (p: 0.00 -> 1.00).
// 0.00-0.14: Hero fades/rises (0.00->0.09); book lifts & opens cover 0 -> -175 deg (0.02->0.14).
// 0.14-0.35: Chapter 01 (book left on desktop); leaf 1->2 turns 0 -> -173 deg (0.25->0.35).
// 0.35-0.56: Chapter 02 (book swings left->right 0.31->0.40); leaf 2->3 turns (0.46->0.56).
// 0.56-0.77: Chapter 03 (book swings right->left 0.52->0.61); leaf 3->4 turns (0.67->0.77).
// 0.77-1.00: Chapter 04 (book swings left->right 0.73->0.82) + release (0.93->1.00).
export const BOOK_BEATS = {
  cover: [0.02, 0.14] as const,
  pages: [
    [0.14, 0.35] as const,
    [0.35, 0.56] as const,
    [0.56, 0.77] as const,
    [0.77, 1.0] as const,
  ],
  leafTurns: [
    [0.25, 0.35] as const,
    [0.46, 0.56] as const,
    [0.67, 0.77] as const,
  ],
};

// [enterStart, enterEnd, exitStart, exitEnd] for Chapters 01..04.
const PANEL_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.14, 0.19, 0.28, 0.33],
  [0.36, 0.41, 0.49, 0.54],
  [0.57, 0.62, 0.7, 0.75],
  [0.78, 0.83, 2, 2],
];

export type BookBeat = "cover" | 0 | 1 | 2 | 3;

export interface BookPose {
  beat: BookBeat;
  frontCoverDeg: number;
  turningLeafDeg: number;
  openT: number;
  openProgress: number;
  leafT: number;
  leafArc: number;
  turnIndex: number;
}

export function sampleBookPose(p: number): BookPose {
  const cp = Math.min(1, Math.max(0, p));
  const openT = smootherstep(
    range(cp, BOOK_BEATS.cover[0], BOOK_BEATS.cover[1]),
  );
  const openProgress = range(cp, BOOK_BEATS.cover[1], 1.0);
  const frontCoverDeg = -175 * openT;

  let beat: BookBeat = "cover";
  let turningLeafDeg = 0;
  let leafT = 0;
  let turnIndex = 0;

  if (cp >= BOOK_BEATS.pages[3][0]) {
    beat = 3;
    turnIndex = 3;
  } else if (cp >= BOOK_BEATS.pages[2][0]) {
    beat = 2;
    turnIndex = 2;
    leafT = smootherstep(
      range(cp, BOOK_BEATS.leafTurns[2][0], BOOK_BEATS.leafTurns[2][1]),
    );
    turningLeafDeg = -173 * leafT;
  } else if (cp >= BOOK_BEATS.pages[1][0]) {
    beat = 1;
    turnIndex = 1;
    leafT = smootherstep(
      range(cp, BOOK_BEATS.leafTurns[1][0], BOOK_BEATS.leafTurns[1][1]),
    );
    turningLeafDeg = -173 * leafT;
  } else if (cp >= BOOK_BEATS.pages[0][0]) {
    beat = 0;
    turnIndex = 0;
    leafT = smootherstep(
      range(cp, BOOK_BEATS.leafTurns[0][0], BOOK_BEATS.leafTurns[0][1]),
    );
    turningLeafDeg = -173 * leafT;
  }

  return {
    beat,
    frontCoverDeg,
    turningLeafDeg,
    openT,
    openProgress,
    leafT,
    leafArc: Math.sin(leafT * Math.PI),
    turnIndex,
  };
}

function samplePanelTransform(
  p: number,
  idx: number,
): { opacity: number; y: number } {
  const [enA, enB, exA, exB] = PANEL_WINDOWS[idx];
  const enterT = smootherstep(range(p, enA, enB));
  const exitT = exA > 1 ? 0 : smootherstep(range(p, exA, exB));
  const opacity = enterT * (1 - exitT);
  const y = (1 - enterT) * 28 - exitT * 24;
  return { opacity, y };
}

const STAGE_W = 84;
const STAGE_H = 68;
const BASE_SQUASH = 0.66;
const LIFT = 1.0;

// Monochrome voxel palette calibrated to #F7F6F2 paper & #111110 ink.
const SHADOW_NEAR = packRgba(216, 213, 205);
const SHADOW_FAR = packRgba(236, 234, 227);
const OUTLINE_COL = packRgba(17, 17, 16);
const CREASE_COL = packRgba(62, 61, 57);
const SPARK_DARK = packRgba(17, 17, 16);
const SPARK_MID = packRgba(118, 115, 108);

const SEGMENT_ANCHORS: ReadonlyArray<{
  beat: BookBeat;
  p: number;
  labelId: string;
  labelEn: string;
}> = [
  { beat: "cover", p: 0.0, labelId: "Sampul", labelEn: "Cover" },
  { beat: 0, p: 0.21, labelId: "01", labelEn: "01" },
  { beat: 1, p: 0.43, labelId: "02", labelEn: "02" },
  { beat: 2, p: 0.64, labelId: "03", labelEn: "03" },
  { beat: 3, p: 0.86, labelId: "04", labelEn: "04" },
];

const FOCUS_OUTLINE =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

interface BookAssets {
  rig: RigMeta;
  volumes: Map<string, VoxelVolume>;
  light: Light;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(cb: () => void): () => void {
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

function loadImageData(src: string, signal: AbortSignal): Promise<ImageLike> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const onAbort = () => {
      img.src = "";
      reject(new DOMException("Aborted", "AbortError"));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
    img.onload = () => {
      signal.removeEventListener("abort", onAbort);
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      if (!ctx) {
        reject(new Error(`Unable to read pixels for ${src}`));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      resolve({ width: data.width, height: data.height, data: data.data });
    };
    img.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error(`Failed to load ${src}`));
    };
    img.src = src;
  });
}

function drawFlipSparks(
  stage: PixelStage,
  originX: number,
  originY: number,
  intensity: number,
  phase: number,
  seed: number,
): void {
  if (intensity < 0.08) return;
  const count = 10;
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2 + seed * 1.37;
    const spread = 14 + phase * 18 + (i % 3) * 4;
    const px = Math.round(originX + Math.cos(t) * spread * 1.15);
    const py = Math.round(
      originY - 12 - Math.abs(Math.sin(t)) * spread * 0.65 - phase * 5,
    );
    if (px < 1 || px >= stage.aw - 1 || py < 1 || py >= stage.ah - 1) continue;
    const idx = py * stage.aw + px;
    if (stage.idBuf[idx] !== 0) continue;
    const col = i % 2 === 0 ? SPARK_DARK : SPARK_MID;
    stage.buf32[idx] = col;
    let x1 = px;
    if (
      intensity > 0.55 &&
      i % 3 === 0 &&
      px + 1 < stage.aw &&
      stage.idBuf[idx + 1] === 0
    ) {
      stage.buf32[idx + 1] = SPARK_MID;
      x1 = px + 1;
    }
    stage.markDirty(px, py, x1, py);
  }
}

function renderBookPose(
  stage: PixelStage,
  assets: BookAssets,
  pose: BookPose,
): void {
  const { rig, volumes, light } = assets;
  const state: Record<string, RigPartState> = {
    front_cover: { angleDeg: pose.frontCoverDeg },
    turning_leaf: { angleDeg: pose.turningLeafDeg },
  };
  const resolved = composeHierarchy(rig.parts, state, rig.center);

  const openArc = Math.sin(pose.openT * Math.PI);
  const swingWave = Math.sin(pose.openProgress * Math.PI * 3) * 0.14;
  const viewYaw =
    lerp(-0.74, -0.18, pose.openT) + swingWave + 0.26 * pose.leafArc;
  const squash =
    lerp(0.52, 0.72, pose.openT) - 0.1 * pose.leafArc - 0.05 * openArc;
  const Rcam = rotAxis("z", viewYaw);

  // Constant art-pixel origin eliminates stair-stepping; all translation/scale/tilt
  // runs in continuous screen pixels on canvasMotionRef.
  const originX = Math.round(STAGE_W * 0.5);
  const bookOriginY = 46;
  const shadowOriginY = 47;

  const instances: VolumeInstance[] = [];
  for (let i = 0; i < rig.parts.length; i++) {
    const part = rig.parts[i];
    const r = resolved.get(part.name);
    const vol = volumes.get(part.name);
    if (!r || !r.visible || !vol) continue;
    const M = mul3(Rcam, r.R);
    const b = mulVec3(Rcam, r.base[0], r.base[1], r.base[2]);
    instances.push({ vol, M, bx: b[0], by: b[1], bz: b[2], partId: i + 1 });
  }

  stage.clear(0);
  drawProjectedShadow(stage, instances, {
    originX,
    originY: shadowOriginY,
    squash: Math.max(0.42, squash - 0.04 * pose.leafArc),
    nearCol: SHADOW_NEAR,
    farCol: SHADOW_FAR,
    dither: true,
  });
  for (const inst of instances) {
    drawVolumeInverse(stage, inst.vol, inst, {
      originX,
      originY: bookOriginY,
      squash,
      lift: LIFT,
      light,
    });
  }
  applyOutlines(stage, {
    outlineCol: OUTLINE_COL,
    creaseCol: CREASE_COL,
    creaseDepth: 3.5,
  });

  if (openArc > 0.18) {
    drawFlipSparks(stage, originX, bookOriginY, openArc, pose.openT, 0.4);
  }
  if (pose.leafArc > 0.15) {
    drawFlipSparks(
      stage,
      originX,
      bookOriginY,
      pose.leafArc,
      pose.leafT,
      pose.turnIndex + 1.7,
    );
  }
}

function formatReadout(beat: BookBeat): string {
  return beat === "cover" ? "00 / 04" : `0${beat + 1} / 04`;
}

export interface BookStageHandle {
  jumpToProgress: (targetP: number) => void;
}

export interface BookStageProps {
  ref?: Ref<BookStageHandle>;
  hero: SiteContent["hero"];
  features: SiteContent["features"];
  locale: Locale;
  onInstallClick: (e: MouseEvent<HTMLAnchorElement>) => void;
}

export default function BookStage({
  ref,
  hero,
  features,
  locale,
  onInstallClick,
}: BookStageProps) {
  const reducedMotion = usePrefersReducedMotion();
  const stageRef = useRef<HTMLElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasMotionRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panelRefs = useRef<Array<HTMLElement | null>>([]);
  const activeBeatRef = useRef<BookBeat>("cover");
  const lastProgressRef = useRef<number>(0);

  const [activeBeat, setActiveBeat] = useState<BookBeat>("cover");
  const [assetStatus, setAssetStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  const assetsRef = useRef<BookAssets | null>(null);

  const jumpToProgress = (targetP: number) => {
    if (reducedMotion) {
      scrollToTarget(targetP <= 0.01 ? "#hero" : "#features");
      return;
    }
    const el = stageRef.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    scrollToTarget(top + targetP * scrollable);
  };

  useImperativeHandle(ref, () => ({
    jumpToProgress,
  }));

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    let stopDrive: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const pixelStage = createStage(STAGE_W, STAGE_H);
    const offscreen = document.createElement("canvas");
    offscreen.width = STAGE_W;
    offscreen.height = STAGE_H;
    const offCtx = offscreen.getContext("2d");
    const imageData = offCtx ? offCtx.createImageData(STAGE_W, STAGE_H) : null;

    const applyStageMotion = (p: number) => {
      // Hero fades and rises in 0.00 -> 0.09.
      const heroEl = heroRef.current;
      if (heroEl) {
        const heroExit = smootherstep(range(p, 0.0, 0.09));
        const heroOpacity = 1 - heroExit;
        const heroY = -32 * heroExit;
        heroEl.style.opacity = heroOpacity.toFixed(4);
        heroEl.style.transform = `translate3d(0, ${heroY.toFixed(2)}px, 0)`;
        heroEl.style.visibility = heroOpacity > 0.01 ? "visible" : "hidden";
        heroEl.style.pointerEvents = heroOpacity > 0.5 ? "auto" : "none";
      }

      // Chapter panels 01..04 (strictly non-overlapping windows).
      for (let i = 0; i < PANEL_WINDOWS.length; i++) {
        const el = panelRefs.current[i];
        if (!el) continue;
        const { opacity, y } = samplePanelTransform(p, i);
        el.style.opacity = opacity.toFixed(4);
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        el.style.visibility = opacity > 0.01 ? "visible" : "hidden";
        el.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
      }

      // Book motion in continuous screen pixels (zero art-pixel stair-stepping).
      const bookMotion = canvasMotionRef.current;
      if (!bookMotion) return;

      const pose = sampleBookPose(p);
      const openT = pose.openT;
      const openArc = Math.sin(openT * Math.PI);
      const releaseT = smootherstep(range(p, 0.93, 1.0));
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isDesktop = vw >= 1024;
      const canvasW = canvasRef.current?.clientWidth ?? 0;
      const closedCenterPx = -(1 - openT) * (canvasW * (12 / STAGE_W));

      let xPx = closedCenterPx;
      let yPx = 0;
      let scale = 1;

      if (isDesktop) {
        const shiftXvw =
          lerp(0, -18, openT) +
          36 * smootherstep(range(p, 0.31, 0.4)) -
          36 * smootherstep(range(p, 0.52, 0.61)) +
          36 * smootherstep(range(p, 0.73, 0.82));
        xPx = (shiftXvw / 100) * vw + closedCenterPx;
        yPx =
          lerp(0.17 * vh, 0, openT) -
          14 * pose.leafArc -
          6 * openArc -
          20 * releaseT;
        scale =
          lerp(1.18, 1.08, openT) +
          0.05 * pose.leafArc +
          0.03 * openArc -
          0.12 * releaseT;
      } else {
        xPx = closedCenterPx;
        yPx =
          lerp(0.21 * vh, -0.25 * vh, openT) -
          10 * pose.leafArc -
          4 * openArc -
          16 * releaseT;
        scale =
          lerp(0.95, 0.82, openT) +
          0.04 * pose.leafArc +
          0.02 * openArc -
          0.08 * releaseT;
      }

      const tiltDeg =
        lerp(-3.5, 0, openT) +
        2.4 * pose.leafArc * (pose.turnIndex % 2 === 0 ? 1 : -1);

      bookMotion.style.transform = `translate3d(${xPx.toFixed(2)}px, ${yPx.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${tiltDeg.toFixed(2)}deg)`;
    };

    const drawAt = (p: number) => {
      const assets = assetsRef.current;
      const wrap = canvasWrapRef.current;
      const canvas = canvasRef.current;
      if (!assets || !wrap || !canvas || !offCtx || !imageData) return;

      const pose = sampleBookPose(p);
      renderBookPose(pixelStage, assets, pose);
      blitStageToCanvas(
        pixelStage,
        offscreen,
        offCtx,
        imageData,
        canvas,
        wrap.clientWidth,
        wrap.clientHeight,
      );
    };

    const onWindowResize = () => {
      if (!reducedMotion) {
        applyStageMotion(lastProgressRef.current);
      }
      drawAt(reducedMotion ? 0.88 : lastProgressRef.current);
    };

    if (!reducedMotion && stageRef.current) {
      applyStageMotion(lastProgressRef.current);
      stopDrive = drive(stageRef.current, (p) => {
        lastProgressRef.current = p;
        const pose = sampleBookPose(p);
        if (pose.beat !== activeBeatRef.current) {
          activeBeatRef.current = pose.beat;
          setActiveBeat(pose.beat);
        }
        applyStageMotion(p);
        drawAt(p);
      });
    }

    window.addEventListener("resize", onWindowResize);

    (async () => {
      try {
        const res = await fetch("/book/rig.json", {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`rig.json HTTP ${res.status}`);
        const rig = (await res.json()) as RigMeta;
        if (!rig.atlas) throw new Error("rig.json missing atlas metadata");

        const [slicesImg, normalsImg] = await Promise.all([
          loadImageData(`/book/${rig.atlas.slices}`, controller.signal),
          rig.atlas.normals
            ? loadImageData(`/book/${rig.atlas.normals}`, controller.signal)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;

        const volumes = new Map<string, VoxelVolume>();
        for (const part of rig.parts) {
          volumes.set(
            part.name,
            decodeAtlasPart(
              { slices: slicesImg, normals: normalsImg },
              rig,
              part,
            ),
          );
        }

        assetsRef.current = {
          rig,
          volumes,
          light: makeLight([-0.52, -0.4, 0.75], BASE_SQUASH, { ambient: 1 }),
        };
        setAssetStatus("ready");

        if (reducedMotion) {
          lastProgressRef.current = 0.88;
          drawAt(0.88);
        } else {
          drawAt(lastProgressRef.current);
          applyStageMotion(lastProgressRef.current);
        }

        if (canvasWrapRef.current && typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => {
            drawAt(reducedMotion ? 0.88 : lastProgressRef.current);
            if (!reducedMotion) {
              applyStageMotion(lastProgressRef.current);
            }
          });
          resizeObserver.observe(canvasWrapRef.current);
        }
      } catch (err) {
        if (
          cancelled ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setAssetStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      stopDrive?.();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", onWindowResize);
    };
  }, [reducedMotion]);

  const handleExploreFeaturesClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    jumpToProgress(0.2);
  };

  const bookAria =
    locale === "id"
      ? "Ilustrasi buku catatan 3D pixel Nulis yang terbuka mengikuti guliran halaman"
      : "3D pixel Nulis notebook illustration opening as you scroll";

  const heroMetaLine = `v${SITE_CONFIG.version} · ${SITE_CONFIG.minAndroid} · ${hero.metaOffline}`;

  const heroContent = (
    <div className="mx-auto w-full max-w-[1360px] px-5 pt-4 sm:px-8 lg:px-12 lg:pt-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-end lg:gap-8">
        <div className="lg:col-span-7">
          <NulisLogoAnimation
            className="flex flex-col items-start"
            svgClassName="-ml-[48px] -mt-6 h-auto w-[220px] select-none sm:-ml-[64px] sm:-mt-8 sm:w-[270px] lg:-ml-[86px] lg:-mt-10 lg:w-[340px]"
          />
          <h1 className="mt-1 font-display text-[2.25rem] font-normal leading-[0.98] tracking-[-0.02em] text-ink sm:text-[2.75rem] lg:text-[clamp(2.5rem,4.5vw,4.25rem)]">
            {SITE_CONFIG.slogan}
          </h1>
        </div>

        <div className="mt-3 flex flex-col items-start lg:col-span-5 lg:mt-0 lg:pb-1.5">
          <p className="max-w-[40ch] text-[15px] leading-[1.6] text-ink-secondary lg:text-[clamp(1rem,1.25vw,1.1875rem)]">
            {hero.subtitle}
          </p>

          <p className="order-2 mt-3 font-mono text-[12px] text-ink-muted tabular-nums lg:order-1 lg:text-[13px]">
            {heroMetaLine}
          </p>

          <div className="order-1 mt-5 flex flex-wrap items-center gap-3 lg:order-2 lg:mt-6">
            <a
              href="#install"
              onClick={onInstallClick}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-ink px-5 font-sans text-[14px] font-medium text-paper transition-colors hover:bg-ink-hover active:scale-[0.99] lg:min-h-[46px] lg:px-6 ${FOCUS_OUTLINE}`}
            >
              {hero.ctaPrimary}
            </a>
            <a
              href="#features"
              onClick={handleExploreFeaturesClick}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-ink/20 bg-transparent px-5 font-sans text-[14px] font-medium text-ink transition-colors hover:bg-paper-lift active:scale-[0.99] lg:min-h-[46px] lg:px-6 ${FOCUS_OUTLINE}`}
            >
              {hero.ctaSecondary}
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  const canvasElement = (
    <div
      ref={canvasWrapRef}
      className="relative flex h-[min(40svh,290px)] w-[min(92vw,360px)] items-center justify-center lg:h-[min(64svh,550px)] lg:w-[min(58vw,680px)]"
    >
      <div
        ref={canvasMotionRef}
        className="flex h-full w-full items-center justify-center will-change-transform"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={bookAria}
          className={`pixel-canvas block transition-opacity duration-200 ${
            assetStatus === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
      {assetStatus === "loading" && (
        <div
          aria-live="polite"
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="font-mono text-[12px] text-ink-subtle">
            {locale === "id" ? "Memuat buku..." : "Loading book..."}
          </span>
        </div>
      )}
      {assetStatus === "error" && (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center px-4 text-center"
        >
          <p className="max-w-[300px] font-mono text-[12px] leading-[1.6] text-ink-secondary">
            {locale === "id"
              ? "Pratinjau buku 3D gagal dimuat. Daftar fitur tetap tersedia."
              : "3D book preview failed to load. Feature list remains available."}
          </p>
        </div>
      )}
    </div>
  );

  if (reducedMotion) {
    return (
      <section
        id="hero"
        ref={stageRef}
        className="pt-18 pb-16 md:pt-24 md:pb-24"
      >
        {heroContent}

        <div className="mx-auto mt-10 flex w-full max-w-[1360px] justify-center px-5 sm:px-8 lg:mt-14 lg:px-12">
          {canvasElement}
        </div>

        <div
          id="features"
          className="mx-auto mt-16 w-full max-w-[1280px] scroll-mt-20 px-5 sm:px-8 lg:mt-20 lg:px-12"
        >
          <h2 className="font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-normal leading-[1.04] tracking-[-0.02em] text-ink">
            {features.heading}
          </h2>
          <p className="mt-4 max-w-[54ch] text-[15px] leading-[1.68] text-ink-secondary sm:text-[16px]">
            {features.intro}
          </p>

          <div className="mt-12 grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
            {features.groups.map((group) => (
              <article key={group.code}>
                <h3 className="font-display text-[1.75rem] font-normal leading-[1.1] tracking-[-0.015em] text-ink">
                  {group.title}
                </h3>
                <ul className="mt-4 space-y-2.5 text-[14.5px] leading-[1.65] text-ink-secondary">
                  {group.items.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="shrink-0 font-mono text-ink-muted"
                      >
                        -
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const activeGroupLabel =
    activeBeat === "cover"
      ? locale === "id"
        ? "Sampul"
        : "Cover"
      : features.groups[activeBeat].title;

  return (
    <section id="hero" ref={stageRef} className="relative h-[580svh]">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-14 md:pt-16">
        {/* Layer 1: Continuous 3D sprite-stacked book camera */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pt-14 md:pt-16">
          {canvasElement}
        </div>

        {/* Layer 2: Frame 1 Hero copy (fades out cleanly in 0.00 -> 0.09) */}
        <div
          ref={heroRef}
          aria-hidden={activeBeat !== "cover"}
          style={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
          className="relative z-20 will-change-[transform,opacity]"
        >
          {heroContent}
        </div>

        {/* Layer 3: Chapter 01-04 narrative overlays */}
        <div className="pointer-events-none absolute inset-x-0 top-[46svh] z-20 px-5 sm:px-8 lg:inset-0 lg:top-16 lg:flex lg:items-center lg:px-12">
          <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 lg:grid-cols-12">
            {features.groups.map((group, idx) => {
              const isCurrent = activeBeat === idx;
              const desktopSlot =
                idx % 2 === 0
                  ? "lg:col-start-7 lg:col-span-6 lg:pl-10"
                  : "lg:col-start-1 lg:col-span-6 lg:pr-10";
              return (
                <article
                  key={group.code}
                  ref={(el) => {
                    panelRefs.current[idx] = el;
                  }}
                  aria-hidden={!isCurrent}
                  style={{
                    opacity: 0,
                    transform: "translate3d(0, 28px, 0)",
                    visibility: "hidden",
                    pointerEvents: "none",
                  }}
                  className={`col-start-1 row-start-1 will-change-[transform,opacity] ${desktopSlot}`}
                >
                  <div className="max-w-[44ch]">
                    <h2 className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-normal leading-[1.06] tracking-[-0.02em] text-ink">
                      {group.title}
                    </h2>
                    <ul className="mt-3.5 space-y-2 text-[13.5px] leading-[1.58] text-ink-secondary sm:mt-4 sm:space-y-2.5 sm:text-[15px] sm:leading-[1.64]">
                      {group.items.map((item) => (
                        <li key={item} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="shrink-0 font-mono text-ink-subtle"
                          >
                            -
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Layer 4: Thin progress line navigation at stage bottom */}
        <div className="pointer-events-auto relative z-30 mt-auto flex shrink-0 items-center justify-center pb-2 md:pb-4">
          <div
            role="group"
            aria-label={
              locale === "id"
                ? "Progres bab fitur"
                : "Feature chapter progress"
            }
            className="flex items-center"
          >
            {SEGMENT_ANCHORS.map((seg) => {
              const isActive = activeBeat === seg.beat;
              const isPast =
                activeBeat !== "cover" &&
                (seg.beat === "cover" || seg.beat < activeBeat);
              const accessibleLabel =
                seg.beat === "cover"
                  ? locale === "id"
                    ? seg.labelId
                    : seg.labelEn
                  : `${locale === "id" ? "Bab" : "Chapter"} ${seg.labelId}: ${features.groups[seg.beat].title}`;
              return (
                <button
                  key={String(seg.beat)}
                  type="button"
                  onClick={() => jumpToProgress(seg.p)}
                  aria-label={accessibleLabel}
                  aria-current={isActive ? "step" : undefined}
                  className={`flex min-h-[44px] min-w-[40px] cursor-pointer items-center justify-center rounded-[2px] ${FOCUS_OUTLINE}`}
                >
                  <span
                    aria-hidden="true"
                    className={`block transition-all duration-200 ${
                      isActive
                        ? "h-[2px] w-7 bg-ink"
                        : isPast
                          ? "h-[2px] w-3.5 bg-ink/40"
                          : "h-[1px] w-3.5 bg-ink/20"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span className="sr-only" aria-live="polite">
            {`${formatReadout(activeBeat)}: ${activeGroupLabel}`}
          </span>
        </div>
      </div>
    </section>
  );
}
