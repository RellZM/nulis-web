"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Locale, SiteContent } from "@/lib/content";
import { drive, lerp, range, scrollToTarget, smootherstep, smoothstep } from "@/lib/scroll-engine";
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

// Choreography progress windows (0.00–1.00 across the pinned 500svh stage).
// 0.00–0.16  Cover opens (front_cover: 0° → -175°, turning_leaf: 0°)
// 0.16–0.37  Page 01/04 (groups[0]); leaf turns 0° → -173° in 0.25–0.37
// 0.37–0.58  Page 02/04 (groups[1]); leaf resets to 0°, turns 0° → -173° in 0.46–0.58
// 0.58–0.79  Page 03/04 (groups[2]); leaf resets to 0°, turns 0° → -173° in 0.67–0.79
// 0.79–1.00  Page 04/04 (groups[3]); book rests open ready for hand-off
export const BOOK_BEATS = {
  cover: [0.0, 0.16] as const,
  pages: [
    [0.16, 0.37] as const,
    [0.37, 0.58] as const,
    [0.58, 0.79] as const,
    [0.79, 1.0] as const,
  ],
  leafTurns: [
    [0.25, 0.37] as const,
    [0.46, 0.58] as const,
    [0.67, 0.79] as const,
  ],
};

// [enterStart, enterEnd, exitStart, exitEnd] synchronized with cover open and leaf turns.
// Non-overlapping windows: previous panel clears as the leaf passes ~90° upright, then next glides in.
const PANEL_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-1, -1, 0.05, 0.12], // cover intro fades out as cover lifts
  [0.13, 0.2, 0.26, 0.31], // 01 clears in first half of leaf turn 01 → 02
  [0.33, 0.4, 0.47, 0.52], // 02 clears in first half of leaf turn 02 → 03
  [0.54, 0.61, 0.68, 0.73], // 03 clears in first half of leaf turn 03 → 04
  [0.75, 0.82, 2, 2], // 04 holds open through end of stage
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
  const openT = smootherstep(range(cp, BOOK_BEATS.cover[0], BOOK_BEATS.cover[1]));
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
    leafT = smootherstep(range(cp, BOOK_BEATS.leafTurns[2][0], BOOK_BEATS.leafTurns[2][1]));
    turningLeafDeg = -173 * leafT;
  } else if (cp >= BOOK_BEATS.pages[1][0]) {
    beat = 1;
    turnIndex = 1;
    leafT = smootherstep(range(cp, BOOK_BEATS.leafTurns[1][0], BOOK_BEATS.leafTurns[1][1]));
    turningLeafDeg = -173 * leafT;
  } else if (cp >= BOOK_BEATS.pages[0][0]) {
    beat = 0;
    turnIndex = 0;
    leafT = smootherstep(range(cp, BOOK_BEATS.leafTurns[0][0], BOOK_BEATS.leafTurns[0][1]));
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

function samplePanelTransform(p: number, idx: number): { opacity: number; y: number; scale: number } {
  const [enA, enB, exA, exB] = PANEL_WINDOWS[idx];
  const enterT = enA < 0 ? 1 : smoothstep(range(p, enA, enB));
  const exitT = exA > 1 ? 0 : smoothstep(range(p, exA, exB));
  const opacity = enterT * (1 - exitT);
  const y = (1 - enterT) * 44 - exitT * 36;
  const scale = lerp(0.95, 1, enterT) * lerp(1, 0.97, exitT);
  return { opacity, y, scale };
}

const STAGE_W = 84;
const STAGE_H = 68;
const BASE_SQUASH = 0.66;
const LIFT = 1.0;

const SHADOW_NEAR = packRgba(222, 219, 210); // deeper monochrome dither shadow
const SHADOW_FAR = packRgba(238, 236, 230);
const OUTLINE_COL = packRgba(20, 20, 19); // --ink (#141413)
const CREASE_COL = packRgba(69, 67, 62); // --ink-secondary (#45433E)
const SPARK_DARK = packRgba(20, 20, 19);
const SPARK_MID = packRgba(118, 115, 107);

const SEGMENT_ANCHORS: ReadonlyArray<{
  beat: BookBeat;
  p: number;
  labelId: string;
  labelEn: string;
}> = [
  { beat: "cover", p: 0.0, labelId: "Sampul buku", labelEn: "Book cover" },
  { beat: 0, p: 0.22, labelId: "Halaman 01", labelEn: "Page 01" },
  { beat: 1, p: 0.43, labelId: "Halaman 02", labelEn: "Page 02" },
  { beat: 2, p: 0.64, labelId: "Halaman 03", labelEn: "Page 03" },
  { beat: 3, p: 0.88, labelId: "Halaman 04", labelEn: "Page 04" },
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
    const py = Math.round(originY - 12 - Math.abs(Math.sin(t)) * spread * 0.65 - phase * 5);
    if (px < 1 || px >= stage.aw - 1 || py < 1 || py >= stage.ah - 1) continue;
    const idx = py * stage.aw + px;
    if (stage.idBuf[idx] !== 0) continue; // never paint over the book itself
    const col = i % 2 === 0 ? SPARK_DARK : SPARK_MID;
    stage.buf32[idx] = col;
    let x1 = px;
    // Small 2px speed-tick on peak momentum
    if (intensity > 0.55 && i % 3 === 0 && px + 1 < stage.aw && stage.idBuf[idx + 1] === 0) {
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

  // Exaggerated, cinematic camera choreography:
  // Closed book starts at a steep dramatic angle (-42°), sweeps wide open (-10°),
  // and whips/tilts dynamically with every page turn.
  const openArc = Math.sin(pose.openT * Math.PI);
  const swingWave = Math.sin(pose.openProgress * Math.PI * 3) * 0.14;
  const viewYaw =
    lerp(-0.74, -0.18, pose.openT) +
    swingWave +
    0.26 * pose.leafArc;
  const squash =
    lerp(0.52, 0.72, pose.openT) - 0.1 * pose.leafArc - 0.05 * openArc;
  const Rcam = rotAxis("z", viewYaw);

  // Keep art-pixel origin anchored steady during flips to avoid multi-pixel stair-stepping;
  // continuous hover lift and horizontal sway happen in screen pixels on canvasMotionRef.
  const originX = Math.round(STAGE_W * 0.5 - (1 - pose.openT) * 12);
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

  // Deterministic monochrome pixel dust/sparks bursting during cover slam & page flips.
  if (openArc > 0.18) {
    drawFlipSparks(stage, originX, bookOriginY, openArc, pose.openT, 0.4);
  }
  if (pose.leafArc > 0.15) {
    drawFlipSparks(stage, originX, bookOriginY, pose.leafArc, pose.leafT, pose.turnIndex + 1.7);
  }
}

function formatReadout(beat: BookBeat): string {
  return beat === "cover" ? "00 / 04" : `0${beat + 1} / 04`;
}

export interface BookStageProps {
  features: SiteContent["features"];
  locale: Locale;
}

export default function BookStage({
  features,
  locale,
}: BookStageProps) {
  const reducedMotion = usePrefersReducedMotion();
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasMotionRef = useRef<HTMLDivElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const activeBeatRef = useRef<BookBeat>("cover");
  const lastProgressRef = useRef<number>(0);

  const [activeBeat, setActiveBeat] = useState<BookBeat>("cover");
  const [assetStatus, setAssetStatus] = useState<"loading" | "ready" | "error">("loading");

  const assetsRef = useRef<BookAssets | null>(null);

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

    const applyPanelStyles = (p: number) => {
      for (let i = 0; i < PANEL_WINDOWS.length; i++) {
        const el = panelRefs.current[i];
        if (!el) continue;
        const { opacity, y, scale } = samplePanelTransform(p, i);
        const visible = opacity > 0.01;
        el.style.opacity = opacity.toFixed(4);
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.visibility = visible ? "visible" : "hidden";
        el.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
      }

      // Exaggerated stage zoom, float & tilt in continuous screen pixels (zero art-px stair-stepping).
      const pose = sampleBookPose(p);
      const openArc = Math.sin(pose.openT * Math.PI);
      const bookMotion = canvasMotionRef.current;
      if (bookMotion) {
        const zoom = lerp(0.92, 1.16, pose.openT) + 0.09 * pose.leafArc + 0.05 * openArc;
        const floatX = Math.sin(pose.openProgress * Math.PI * 2) * 10;
        const floatY = -18 * pose.leafArc - 8 * openArc;
        const tiltDeg = lerp(-4, 0, pose.openT) + 3.0 * pose.leafArc * (pose.turnIndex % 2 === 0 ? 1 : -1);
        bookMotion.style.transform = `translate3d(${floatX.toFixed(2)}px, ${floatY.toFixed(2)}px, 0) scale(${zoom.toFixed(4)}) rotate(${tiltDeg.toFixed(2)}deg)`;
      }

      const wm = watermarkRef.current;
      if (wm) {
        const shiftX = lerp(42, -48, p);
        const shiftY = lerp(24, -24, p);
        wm.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0)`;
      }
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

    if (!reducedMotion && stageRef.current) {
      applyPanelStyles(lastProgressRef.current);
      stopDrive = drive(stageRef.current, (p) => {
        lastProgressRef.current = p;
        const pose = sampleBookPose(p);
        if (pose.beat !== activeBeatRef.current) {
          activeBeatRef.current = pose.beat;
          setActiveBeat(pose.beat);
        }
        applyPanelStyles(p);
        drawAt(p);
      });
    }

    (async () => {
      try {
        const res = await fetch("/book/rig.json", { signal: controller.signal });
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
            decodeAtlasPart({ slices: slicesImg, normals: normalsImg }, rig, part),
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
        }

        if (canvasWrapRef.current && typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => {
            drawAt(reducedMotion ? 0.88 : lastProgressRef.current);
          });
          resizeObserver.observe(canvasWrapRef.current);
        }
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === "AbortError")) {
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
    };
  }, [reducedMotion]);

  const jumpToBeat = (targetP: number) => {
    const el = stageRef.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    scrollToTarget(top + targetP * scrollable);
  };

  const bookAria =
    locale === "id"
      ? "Ilustrasi buku catatan 3D pixel Nulis yang terbuka mengikuti guliran halaman"
      : "3D pixel Nulis notebook illustration opening as you scroll";

  const canvasElement = (
    <div
      ref={canvasWrapRef}
      className="relative flex h-full min-h-0 min-w-0 flex-1 items-center justify-center"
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
          <span className="font-mono text-[12px] text-ink-graphite">
            {locale === "id" ? "Memuat buku…" : "Loading book…"}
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
        id="features"
        ref={stageRef}
        className="scroll-mt-16 py-20 md:py-28"
      >
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8 lg:px-12">
          <h2 className="font-display text-[1.5rem] font-normal leading-[1.2] text-ink sm:text-[2rem]">
            {features.heading}
          </h2>
          <p className="mt-3 max-w-[620px] text-[15px] leading-[1.65] text-ink-secondary sm:text-[16px]">
            {features.intro}
          </p>

          <div className="mt-12 flex h-[240px] w-full items-center justify-center sm:h-[340px]">
            {canvasElement}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
            {features.groups.map((group) => (
              <article key={group.code}>
                <h3 className="font-display text-[1.0625rem] font-normal leading-[1.25] text-ink">
                  {group.title}
                </h3>
                <ul className="mt-4 space-y-2.5 text-[14px] leading-[1.6] text-ink-secondary sm:text-[15px]">
                  {group.items.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-[0.58em] h-1.5 w-1.5 shrink-0 bg-ink"
                      />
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
    <section
      id="features"
      ref={stageRef}
      className="relative h-[500svh] scroll-mt-14 md:scroll-mt-16"
    >
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden bg-transparent pt-14 md:pt-16">
        {/* Giant monochrome parallax chapter numeral behind the stage */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden will-change-transform"
        >
          <span className="font-display text-[clamp(11rem,32vw,26rem)] leading-none tracking-[-0.06em] text-ink/[0.045]">
            {activeBeat === "cover" ? "00" : `0${activeBeat + 1}`}
          </span>
        </div>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1360px] min-h-0 flex-1 flex-col justify-between gap-2 px-5 py-3 sm:px-8 lg:gap-4 lg:px-12 lg:py-8">
          {/* Full-bleed borderless stage: oversized 3D pixel book + dramatic crossfading copy */}
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="flex h-[46svh] min-h-[250px] max-h-[400px] w-full shrink-0 items-stretch justify-center lg:col-span-7 lg:h-[76svh] lg:max-h-[720px] lg:min-h-[460px]">
              {canvasElement}
            </div>

            <div className="grid min-h-0 flex-1 items-start lg:col-span-5 lg:flex-initial lg:items-center">
              {/* Layer 0: Cover intro */}
              <div
                ref={(el) => {
                  panelRefs.current[0] = el;
                }}
                aria-hidden={activeBeat !== "cover"}
                style={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
                className="col-start-1 row-start-1 will-change-[transform,opacity]"
              >
                <h2 className="font-display text-[1.3rem] font-normal leading-[1.25] text-ink sm:text-[1.7rem] lg:text-[1.9rem]">
                  {features.heading}
                </h2>
                <p className="mt-3.5 max-w-[44ch] text-[14px] leading-[1.65] text-ink-secondary sm:text-[15px] lg:text-[16px]">
                  {features.intro}
                </p>
              </div>

              {/* Layers 1..4: Feature pages 01–04 */}
              {features.groups.map((group, idx) => {
                const isCurrent = activeBeat === idx;
                return (
                  <div
                    key={group.code}
                    ref={(el) => {
                      panelRefs.current[idx + 1] = el;
                    }}
                    aria-hidden={!isCurrent}
                    style={{
                      opacity: 0,
                      transform: "translate3d(0, 44px, 0) scale(0.95)",
                      visibility: "hidden",
                      pointerEvents: "none",
                    }}
                    className="col-start-1 row-start-1 will-change-[transform,opacity]"
                  >
                    <h3 className="font-display text-[1.15rem] font-normal leading-[1.25] text-ink sm:text-[1.4rem] lg:text-[1.6rem]">
                      {group.title}
                    </h3>
                    <ul className="mt-3.5 space-y-2 text-[13.5px] leading-[1.58] text-ink-secondary sm:mt-4 sm:space-y-2.5 sm:text-[15px] sm:leading-[1.62]">
                      {group.items.map((item) => (
                        <li key={item} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-[0.58em] h-1.5 w-1.5 shrink-0 bg-ink"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Minimal borderless pixel square indicator */}
          <div className="flex shrink-0 items-center justify-center pt-1">
            <div
              role="group"
              aria-label={
                locale === "id" ? "Progres bab fitur" : "Feature chapter progress"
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
                    : `${locale === "id" ? seg.labelId : seg.labelEn}: ${features.groups[seg.beat].title}`;
                return (
                  <button
                    key={String(seg.beat)}
                    type="button"
                    onClick={() => jumpToBeat(seg.p)}
                    aria-label={accessibleLabel}
                    aria-current={isActive ? "step" : undefined}
                    className={`flex min-h-[44px] min-w-[36px] cursor-pointer items-center justify-center rounded-[2px] transition-opacity ${FOCUS_OUTLINE}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-2.5 w-2.5 transition-colors ${
                        isActive
                          ? "bg-ink"
                          : isPast
                            ? "bg-ink-graphite/60"
                            : "border border-ink-graphite bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="sr-only" aria-live="polite">
              {`${formatReadout(activeBeat)} — ${activeGroupLabel}`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
