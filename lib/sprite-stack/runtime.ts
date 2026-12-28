// Minimal TypeScript adaptation of the sprite-stacking 2.5D slice runtime.
// Renders 1x art-pixel voxels into a shared z-buffer with a single outer 1px outline,
// then blits to the display canvas with integer scaling and imageSmoothingEnabled = false.

export const MAT_MATTE = 0;
export const MAT_SATIN = 1;
export const MAT_CHROME = 2;
export const MAT_GLASS = 3;

const BAYER4 = new Uint8Array([
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
]);

export type Vec3 = [number, number, number];
export type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

export interface ImageLike {
  width: number;
  height: number;
  data: Uint8ClampedArray | Uint8Array;
}

export interface RigPartMeta {
  name: string;
  w: number;
  l: number;
  h: number;
  offset: Vec3;
  pivot: Vec3;
  axis: "x" | "y" | "z" | null;
  parent?: string;
  initialAngle?: number;
  limits?: [number, number];
  slices?: string;
  normals?: string;
  voxels?: number;
}

export interface RigAtlasPartRow {
  y: number;
  w: number;
  l: number;
  h: number;
}

export interface RigMeta {
  version: number;
  bounds: { w: number; l: number; h: number };
  center: Vec3;
  parts: RigPartMeta[];
  atlas?: {
    width: number;
    height: number;
    slices: string;
    normals?: string;
    parts: Record<string, RigAtlasPartRow>;
  };
}

export interface RigPartState {
  angleDeg?: number;
  visible?: boolean;
  dx?: number;
  dy?: number;
  dz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

export interface ResolvedPart {
  R: Mat3;
  t: Vec3;
  base: Vec3;
  visible: boolean;
}

export interface PixelStage {
  aw: number;
  ah: number;
  buf32: Uint32Array;
  zBuf: Float32Array;
  idBuf: Uint16Array;
  shBuf: Uint8Array;
  emiBuf: Uint8Array;
  dirtyX0: number;
  dirtyY0: number;
  dirtyX1: number;
  dirtyY1: number;
  _dirtyAll: boolean;
  markDirty(x0: number, y0: number, x1: number, y1: number): void;
  clear(bgCol?: number): void;
}

export interface SurfaceVoxels {
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
}

export interface VoxelVolume {
  name: string;
  w: number;
  l: number;
  h: number;
  strideZ: number;
  occCount: number;
  palCount: number;
  palRgb: Uint8Array;
  offset: Vec3;
  pivot: Vec3;
  voxId: Uint16Array | Int32Array;
  vPal: Uint8Array | Uint16Array | Uint32Array;
  vNorm: Int8Array | null;
  vMeta: Uint8Array | null;
  hasSpec: boolean;
  hasEmi: boolean;
  sliceBounds: Int16Array;
  sliceNonEmpty: Uint8Array;
  boundsXZ: Int16Array;
  nonEmptyXZ: Uint8Array;
  boundsYZ: Int16Array;
  nonEmptyYZ: Uint8Array;
  _celLut: Uint32Array | null;
  _celAmb: number;
  _celEmi: number;
  readonly surf: SurfaceVoxels;
}

export interface Light {
  lx: number;
  ly: number;
  lz: number;
  hx: number;
  hy: number;
  hz: number;
  sinE: number;
  cosE: number;
  ambient: number;
  emissiveBoost: number;
}

export interface VolumeInstance {
  vol: VoxelVolume;
  M: Mat3;
  bx: number;
  by: number;
  bz: number;
  partId?: number;
}

export const clamp = (x: number, lo = 0, hi = 1): number =>
  x < lo ? lo : x > hi ? hi : x;

export const smoothstep = (x: number): number => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};

export const packRgba = (r: number, g: number, b: number, a = 255): number =>
  (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;

export function assertSheetWidthDivisible(
  sheetWidth: number,
  count: number,
  label = "sheet",
): void {
  if (!Number.isInteger(count) || count <= 0 || sheetWidth % count !== 0) {
    throw new Error(
      `Invalid strip width for ${label}: ${sheetWidth} is not divisible by ${count}`,
    );
  }
}

export function rotAxis(axis: "x" | "y" | "z", rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  if (axis === "x") return [1, 0, 0, 0, c, -s, 0, s, c];
  if (axis === "y") return [c, 0, s, 0, 1, 0, -s, 0, c];
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

export function rotXYZ(rx: number, ry: number, rz: number): Mat3 {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx,
  ];
}

export function mul3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

export function mulVec3(m: Mat3, x: number, y: number, z: number): Vec3 {
  return [
    m[0] * x + m[1] * y + m[2] * z,
    m[3] * x + m[4] * y + m[5] * z,
    m[6] * x + m[7] * y + m[8] * z,
  ];
}

export function createStage(aw: number, ah: number): PixelStage {
  if (!Number.isInteger(aw) || !Number.isInteger(ah) || aw < 0 || ah < 0) {
    throw new RangeError(
      `Stage dimensions must be non-negative integers, got ${aw}x${ah}`,
    );
  }
  const n = aw * ah;
  const buf32 = new Uint32Array(n);
  const zBuf = new Float32Array(n).fill(-1e9);
  const idBuf = new Uint16Array(n);
  const shBuf = new Uint8Array(n);
  const emiBuf = new Uint8Array(n);

  const stage: PixelStage = {
    aw,
    ah,
    buf32,
    zBuf,
    idBuf,
    shBuf,
    emiBuf,
    dirtyX0: 0,
    dirtyY0: 0,
    dirtyX1: aw - 1,
    dirtyY1: ah - 1,
    _dirtyAll: true,
    markDirty(x0, y0, x1, y1) {
      if (!(x0 <= x1 && y0 <= y1 && x1 >= 0 && y1 >= 0 && x0 < aw && y0 < ah)) {
        return;
      }
      const ix0 = Math.floor(x0);
      const iy0 = Math.floor(y0);
      const ix1 = Math.ceil(x1);
      const iy1 = Math.ceil(y1);
      if (ix0 < stage.dirtyX0) stage.dirtyX0 = ix0 < 0 ? 0 : ix0;
      if (iy0 < stage.dirtyY0) stage.dirtyY0 = iy0 < 0 ? 0 : iy0;
      if (ix1 > stage.dirtyX1) stage.dirtyX1 = ix1 >= aw ? aw - 1 : ix1;
      if (iy1 > stage.dirtyY1) stage.dirtyY1 = iy1 >= ah ? ah - 1 : iy1;
    },
    clear(bgCol = 0) {
      buf32.fill(bgCol);
      const dw = stage.dirtyX1 - stage.dirtyX0 + 1;
      const dh = stage.dirtyY1 - stage.dirtyY0 + 1;
      if (stage._dirtyAll || (dw > 0 && dh > 0 && dw * dh > n * 0.25)) {
        zBuf.fill(-1e9);
        idBuf.fill(0);
        shBuf.fill(0);
        emiBuf.fill(0);
      } else if (dw > 0 && dh > 0) {
        const x0 = stage.dirtyX0;
        const x1 = stage.dirtyX1 + 1;
        for (let y = stage.dirtyY0; y <= stage.dirtyY1; y++) {
          const r = y * aw;
          zBuf.fill(-1e9, r + x0, r + x1);
          idBuf.fill(0, r + x0, r + x1);
          shBuf.fill(0, r + x0, r + x1);
          emiBuf.fill(0, r + x0, r + x1);
        }
      }
      stage.dirtyX0 = aw;
      stage.dirtyY0 = ah;
      stage.dirtyX1 = -1;
      stage.dirtyY1 = -1;
      stage._dirtyAll = false;
    },
  };

  return stage;
}

export function decodeStripVolume(
  slices: ImageLike,
  meta: RigPartMeta,
  {
    normals = null,
    yOffset = 0,
    isAtlas = false,
  }: {
    normals?: ImageLike | null;
    yOffset?: number;
    isAtlas?: boolean;
  } = {},
): VoxelVolume {
  const { w, l, h } = meta;
  const label = meta.name || "part";
  if (!Number.isInteger(w) || !Number.isInteger(l) || !Number.isInteger(h) || w < 0 || l < 0 || h < 0) {
    throw new RangeError(`Invalid volume dimensions for ${label}: ${w}x${l}x${h}`);
  }
  if (!Number.isInteger(yOffset) || yOffset < 0) {
    throw new RangeError(`Invalid yOffset for ${label}: ${yOffset}`);
  }
  if (!isAtlas && yOffset === 0) {
    assertSheetWidthDivisible(slices.width, h, label);
    if (slices.width !== w * h || slices.height !== l) {
      throw new Error(
        `Strip mismatch for ${label}: got ${slices.width}x${slices.height}, expected ${w * h}x${l}`,
      );
    }
  }
  if (!(slices.width >= w * h) || !(yOffset + l <= slices.height)) {
    throw new Error(
      `Atlas row out of bounds for ${label}: need ${w * h}x(${yOffset}+${l}), atlas is ${slices.width}x${slices.height}`,
    );
  }

  const n = w * l * h;
  const sw = slices.width;
  const minBytes = n > 0 ? (yOffset + l) * sw * 4 : 0;
  if (minBytes > 0 && slices.data.length < minBytes) {
    throw new RangeError(`slices buffer too short for ${label}`);
  }
  if (normals) {
    if (normals.width !== sw || !(normals.height >= yOffset + l)) {
      throw new Error(
        `normals mismatch for ${label}: got ${normals.width}x${normals.height}`,
      );
    }
    if (minBytes > 0 && normals.data.length < minBytes) {
      throw new RangeError(`normals buffer too short for ${label}`);
    }
  }

  const sD = slices.data;
  const nD = normals ? normals.data : null;
  const strideZ = l * w;
  const sliceBounds = new Int16Array(h * 4);
  const sliceNonEmpty = new Uint8Array(h);
  const boundsXZ = new Int16Array(l * 4);
  const nonEmptyXZ = new Uint8Array(l);
  const boundsYZ = new Int16Array(w * 4);
  const nonEmptyYZ = new Uint8Array(w);

  for (let y = 0; y < l; y++) {
    const o = y * 4;
    boundsXZ[o] = w;
    boundsXZ[o + 1] = -1;
    boundsXZ[o + 2] = h;
    boundsXZ[o + 3] = -1;
  }
  for (let x = 0; x < w; x++) {
    const o = x * 4;
    boundsYZ[o] = l;
    boundsYZ[o + 1] = -1;
    boundsYZ[o + 2] = h;
    boundsYZ[o + 3] = -1;
  }

  let voxId: Uint16Array | Int32Array = new Uint16Array(n);
  let cap = Math.min(n + 1, Math.max(256, (n >> 2) + 16));
  let vPalBuf = new Uint32Array(cap);
  let vNormBuf = nD ? new Int8Array(cap * 3) : null;

  const grow = () => {
    const nCap = Math.min(n + 1, cap * 2);
    const np = new Uint32Array(nCap);
    np.set(vPalBuf);
    vPalBuf = np;
    if (vNormBuf) {
      const nn = new Int8Array(nCap * 3);
      nn.set(vNormBuf);
      vNormBuf = nn;
    }
    cap = nCap;
  };

  const palMap = new Map<number, number>();
  const palList: number[] = [];
  let lastKey = -1;
  let lastPid = 0;
  let nextId = 1;
  const nScale = 127 / 127.5;

  for (let z = 0; z < h; z++) {
    let x0 = w, x1 = -1, y0 = l, y1 = -1;
    const xOff = z * w;
    const zB = z * strideZ;
    for (let y = 0; y < l; y++) {
      const rImg = (yOffset + y) * sw + xOff;
      const rVol = zB + y * w;
      const xzO = y * 4;
      let rx0 = boundsXZ[xzO], rx1 = boundsXZ[xzO + 1];
      let rz0 = boundsXZ[xzO + 2], rz1 = boundsXZ[xzO + 3];
      for (let x = 0; x < w; x++) {
        const pi = (rImg + x) * 4;
        if (!(sD[pi + 3] > 127)) continue;
        if (nextId === 65535 && voxId instanceof Uint16Array) {
          const wide = new Int32Array(n);
          wide.set(voxId);
          voxId = wide;
        }
        if (nextId >= cap) grow();
        const sid = nextId++;
        voxId[rVol + x] = sid;
        const r8 = sD[pi], g8 = sD[pi + 1], b8 = sD[pi + 2];
        const key = (r8 << 16) | (g8 << 8) | b8;
        let pid: number;
        if (key === lastKey) {
          pid = lastPid;
        } else {
          const found = palMap.get(key);
          if (found === undefined) {
            pid = palList.length / 3;
            palMap.set(key, pid);
            palList.push(r8, g8, b8);
          } else {
            pid = found;
          }
          lastKey = key;
          lastPid = pid;
        }
        vPalBuf[sid] = pid;
        if (vNormBuf && nD) {
          const ni = sid * 3;
          vNormBuf[ni] = Math.round(nD[pi] * nScale - 127);
          vNormBuf[ni + 1] = Math.round(nD[pi + 1] * nScale - 127);
          vNormBuf[ni + 2] = Math.round(nD[pi + 2] * nScale - 127);
        }
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (x < rx0) rx0 = x;
        if (x > rx1) rx1 = x;
        if (z < rz0) rz0 = z;
        if (z > rz1) rz1 = z;
        const yzO = x * 4;
        if (y < boundsYZ[yzO]) boundsYZ[yzO] = y;
        if (y > boundsYZ[yzO + 1]) boundsYZ[yzO + 1] = y;
        if (z < boundsYZ[yzO + 2]) boundsYZ[yzO + 2] = z;
        if (z > boundsYZ[yzO + 3]) boundsYZ[yzO + 3] = z;
      }
      boundsXZ[xzO] = rx0;
      boundsXZ[xzO + 1] = rx1;
      boundsXZ[xzO + 2] = rz0;
      boundsXZ[xzO + 3] = rz1;
    }
    const zO = z * 4;
    sliceBounds[zO] = x0;
    sliceBounds[zO + 1] = x1;
    sliceBounds[zO + 2] = y0;
    sliceBounds[zO + 3] = y1;
    sliceNonEmpty[z] = x1 >= x0 ? 1 : 0;
  }

  for (let y = 0; y < l; y++) {
    nonEmptyXZ[y] = boundsXZ[y * 4 + 1] >= boundsXZ[y * 4] ? 1 : 0;
  }
  for (let x = 0; x < w; x++) {
    nonEmptyYZ[x] = boundsYZ[x * 4 + 1] >= boundsYZ[x * 4] ? 1 : 0;
  }

  const palCount = palList.length / 3;
  const palRgb = new Uint8Array(palList);
  const vPal =
    palCount <= 255
      ? new Uint8Array(nextId)
      : palCount <= 65535
        ? new Uint16Array(nextId)
        : new Uint32Array(nextId);
  for (let i = 1; i < nextId; i++) vPal[i] = vPalBuf[i];
  const vNorm = vNormBuf ? vNormBuf.slice(0, nextId * 3) : null;

  let lazySurf: SurfaceVoxels | null = null;
  return {
    name: label,
    w,
    l,
    h,
    strideZ,
    occCount: nextId - 1,
    palCount,
    palRgb,
    offset: [meta.offset[0], meta.offset[1], meta.offset[2]],
    pivot: [meta.pivot[0], meta.pivot[1], meta.pivot[2]],
    voxId,
    vPal,
    vNorm,
    vMeta: null,
    hasSpec: false,
    hasEmi: false,
    sliceBounds,
    sliceNonEmpty,
    boundsXZ,
    nonEmptyXZ,
    boundsYZ,
    nonEmptyYZ,
    _celLut: null,
    _celAmb: NaN,
    _celEmi: NaN,
    get surf(): SurfaceVoxels {
      if (!lazySurf) {
        const sxL: number[] = [];
        const syL: number[] = [];
        const szL: number[] = [];
        for (let z = 0; z < h; z++) {
          if (!sliceNonEmpty[z]) continue;
          const zB = z * strideZ;
          const zO = z * 4;
          const x0 = sliceBounds[zO], x1 = sliceBounds[zO + 1];
          const y0 = sliceBounds[zO + 2], y1 = sliceBounds[zO + 3];
          for (let y = y0; y <= y1; y++) {
            const rVol = zB + y * w;
            for (let x = x0; x <= x1; x++) {
              const vi = rVol + x;
              if (!voxId[vi]) continue;
              if (
                x === 0 || x === w - 1 ||
                y === 0 || y === l - 1 ||
                z === 0 || z === h - 1 ||
                !voxId[vi - 1] || !voxId[vi + 1] ||
                !voxId[vi - w] || !voxId[vi + w] ||
                !voxId[vi - strideZ] || !voxId[vi + strideZ]
              ) {
                sxL.push(x);
                syL.push(y);
                szL.push(z);
              }
            }
          }
        }
        lazySurf = {
          count: sxL.length,
          x: new Float32Array(sxL),
          y: new Float32Array(syL),
          z: new Float32Array(szL),
        };
      }
      return lazySurf;
    },
  };
}

export function decodeAtlasPart(
  atlasImages: { slices: ImageLike; normals?: ImageLike | null },
  rigMeta: RigMeta,
  partMeta: RigPartMeta,
): VoxelVolume {
  const row = rigMeta.atlas?.parts?.[partMeta.name];
  if (!row) {
    throw new Error(`Part '${partMeta.name}' not found in rig.atlas.parts`);
  }
  if (row.w !== partMeta.w || row.l !== partMeta.l || row.h !== partMeta.h) {
    throw new Error(
      `Atlas row metadata mismatch for '${partMeta.name}': row ${row.w}x${row.l}x${row.h} vs part ${partMeta.w}x${partMeta.l}x${partMeta.h}`,
    );
  }
  return decodeStripVolume(atlasImages.slices, partMeta, {
    normals: atlasImages.normals ?? null,
    yOffset: row.y,
    isAtlas: true,
  });
}

function buildCelLut(vol: VoxelVolume, amb: number, emiBoost: number): Uint32Array {
  const { palRgb, palCount } = vol;
  const lut =
    vol._celLut && vol._celLut.length === palCount * 5
      ? vol._celLut
      : new Uint32Array(palCount * 5);
  const b0 = 0.73 * amb;
  const b1 = 0.87 * amb;
  const b2 = 1.01 * amb;
  const b3 = 1.14 * amb;
  for (let p = 0; p < palCount; p++) {
    const r = palRgb[p * 3];
    const g = palRgb[p * 3 + 1];
    const b = palRgb[p * 3 + 2];
    const o = p * 5;
    lut[o] = packRgba(clamp(Math.round(r * b0), 0, 255), clamp(Math.round(g * b0), 0, 255), clamp(Math.round(b * b0), 0, 255));
    lut[o + 1] = packRgba(clamp(Math.round(r * b1), 0, 255), clamp(Math.round(g * b1), 0, 255), clamp(Math.round(b * b1), 0, 255));
    lut[o + 2] = packRgba(clamp(Math.round(r * b2), 0, 255), clamp(Math.round(g * b2), 0, 255), clamp(Math.round(b * b2), 0, 255));
    lut[o + 3] = packRgba(clamp(Math.round(r * b3), 0, 255), clamp(Math.round(g * b3), 0, 255), clamp(Math.round(b * b3), 0, 255));
    lut[o + 4] = packRgba(
      Math.min(255, Math.round(r * emiBoost + 16)),
      Math.min(255, Math.round(g * emiBoost + 12)),
      Math.min(255, Math.round(b * emiBoost + 8)),
    );
  }
  vol._celLut = lut;
  vol._celAmb = amb;
  vol._celEmi = emiBoost;
  return lut;
}

export function makeLight(
  keyDir: Vec3 = [-0.52, -0.4, 0.75],
  squash = 0.68,
  { ambient = 1, emissiveBoost = 1.12 } = {},
): Light {
  const elev = Math.asin(clamp(squash, 0.2, 1));
  const sinE = Math.sin(elev);
  const cosE = Math.cos(elev);
  const kl = Math.hypot(keyDir[0], keyDir[1], keyDir[2]) || 1;
  const lx = keyDir[0] / kl;
  const ly = keyDir[1] / kl;
  const lz = keyDir[2] / kl;
  const hx0 = lx;
  const hy0 = ly + cosE;
  const hz0 = lz + sinE;
  const hl = Math.hypot(hx0, hy0, hz0) || 1;
  return {
    lx, ly, lz,
    hx: hx0 / hl, hy: hy0 / hl, hz: hz0 / hl,
    sinE, cosE, ambient, emissiveBoost,
  };
}

function rasterSlicePlane(
  stage: PixelStage,
  vol: VoxelVolume,
  M: Mat3,
  bx: number,
  by: number,
  bz: number,
  partId: number,
  originX: number,
  originY: number,
  squash: number,
  lift: number,
  light: Light,
  uCol: number,
  vCol: number,
  sCol: number,
  sLen: number,
  sStep: number,
  strideU: number,
  strideV: number,
  strideS: number,
  boundsArr: Int16Array,
  nonEmptyArr: Uint8Array,
): void {
  const { aw, ah, buf32, zBuf, idBuf, emiBuf } = stage;
  const { voxId, vPal, vNorm } = vol;
  const { sinE, cosE, ambient, emissiveBoost } = light;

  const A11 = M[uCol];
  const A12 = M[vCol];
  const A21 = M[3 + uCol] * squash - M[6 + uCol] * lift;
  const A22 = M[3 + vCol] * squash - M[6 + vCol] * lift;
  const det = A11 * A22 - A12 * A21;
  if (Math.abs(det) < 0.08) return;

  const invDet = 1 / det;
  const duDx = A22 * invDet;
  const duDy = -A12 * invDet;
  const dvDx = -A21 * invDet;
  const dvDy = A11 * invDet;
  const ddDu = M[3 + uCol] * cosE + M[6 + uCol] * sinE;
  const ddDv = M[3 + vCol] * cosE + M[6 + vCol] * sinE;
  const ddDx = ddDu * duDx + ddDv * dvDx;
  const ddDy = ddDu * duDy + ddDv * dvDy;
  const ddDs = M[3 + sCol] * cosE + M[6 + sCol] * sinE;
  const duDxFp = Math.round(duDx * 65536);
  const dvDxFp = Math.round(dvDx * 65536);
  const steps = Math.floor((sLen - 0.01) / sStep);
  const reverse = ddDs >= 0;
  const sStart = reverse ? steps : 0;
  const sEnd = reverse ? -1 : steps + 1;
  const sDir = reverse ? -1 : 1;

  const celLut =
    vol._celAmb === ambient && vol._celEmi === emissiveBoost && vol._celLut
      ? vol._celLut
      : buildCelLut(vol, ambient, emissiveBoost);

  const inv127 = 1 / 127;
  const llx = (M[0] * light.lx + M[3] * light.ly + M[6] * light.lz) * inv127;
  const lly = (M[1] * light.lx + M[4] * light.ly + M[7] * light.lz) * inv127;
  const llz = (M[2] * light.lx + M[5] * light.ly + M[8] * light.lz) * inv127;
  const flatNdl = M[2] * light.lx + M[5] * light.ly + M[8] * light.lz;
  const flatBand = flatNdl > 0.52 ? 3 : flatNdl > 0.12 ? 2 : flatNdl > -0.34 ? 1 : 0;
  const padX = 0.5 * (Math.abs(A11) + Math.abs(A12));
  const padY = 0.5 * (Math.abs(A21) + Math.abs(A22));
  let dMinX = aw, dMinY = ah, dMaxX = -1, dMaxY = -1;
  const mS0 = M[sCol], mS1 = M[3 + sCol], mS2 = M[6 + sCol];
  const fullId = partId << 7;

  for (let si = sStart; si !== sEnd; si += sDir) {
    const sf = si * sStep;
    const s = Math.min(sLen - 1, Math.floor(sf));
    if (!nonEmptyArr[s]) continue;
    const bOff = s * 4;
    const u0 = boundsArr[bOff], u1 = boundsArr[bOff + 1];
    const v0 = boundsArr[bOff + 2], v1 = boundsArr[bOff + 3];
    const sBase = s * strideS;
    const depthBias = sStep < 0.9 && sf - s > 0.25 ? -0.25 : 0;

    const wx0 = bx + mS0 * sf;
    const wy0 = by + mS1 * sf;
    const wz0 = bz + mS2 * sf;
    const sx0 = originX + wx0;
    const sy0 = originY + wy0 * squash - wz0 * lift;
    const d0 = wy0 * cosE + wz0 * sinE + depthBias;

    const c0x = sx0 + A11 * u0 + A12 * v0, c0y = sy0 + A21 * u0 + A22 * v0;
    const c1x = sx0 + A11 * u1 + A12 * v0, c1y = sy0 + A21 * u1 + A22 * v0;
    const c2x = sx0 + A11 * u0 + A12 * v1, c2y = sy0 + A21 * u0 + A22 * v1;
    const c3x = sx0 + A11 * u1 + A12 * v1, c3y = sy0 + A21 * u1 + A22 * v1;
    const minX = Math.max(1, Math.floor(Math.min(c0x, c1x, c2x, c3x) - padX));
    const maxX = Math.min(aw - 2, Math.ceil(Math.max(c0x, c1x, c2x, c3x) + padX));
    const minY = Math.max(1, Math.floor(Math.min(c0y, c1y, c2y, c3y) - padY));
    const maxY = Math.min(ah - 2, Math.ceil(Math.max(c0y, c1y, c2y, c3y) + padY));
    if (minX > maxX || minY > maxY) continue;
    if (minX < dMinX) dMinX = minX;
    if (minY < dMinY) dMinY = minY;
    if (maxX > dMaxX) dMaxX = maxX;
    if (maxY > dMaxY) dMaxY = maxY;

    const uLo = u0 - 0.5, uHi = u1 + 0.5;
    const vLo = v0 - 0.5, vHi = v1 + 0.5;
    const uMinFp = u0 * 65536, uMaxFp = (u1 + 1) * 65536 - 1;
    const vMinFp = v0 * 65536, vMaxFp = (v1 + 1) * 65536 - 1;
    let uRow = duDx * (minX - sx0) + duDy * (minY - sy0);
    let vRow = dvDx * (minX - sx0) + dvDy * (minY - sy0);
    let dRow = d0 + ddDx * (minX - sx0) + ddDy * (minY - sy0);

    for (let py = minY; py <= maxY; py++, uRow += duDy, vRow += dvDy, dRow += ddDy) {
      let xA = minX, xB = maxX;
      if (duDx > 1e-7) {
        const a = minX + Math.ceil((uLo - uRow) / duDx - 1e-9);
        const b = minX + Math.floor((uHi - uRow) / duDx + 1e-9);
        if (a > xA) xA = a;
        if (b < xB) xB = b;
      } else if (duDx < -1e-7) {
        const a = minX + Math.ceil((uHi - uRow) / duDx - 1e-9);
        const b = minX + Math.floor((uLo - uRow) / duDx + 1e-9);
        if (a > xA) xA = a;
        if (b < xB) xB = b;
      } else if (uRow < uLo || uRow > uHi) continue;
      if (xA > xB) continue;

      if (dvDx > 1e-7) {
        const a = minX + Math.ceil((vLo - vRow) / dvDx - 1e-9);
        const b = minX + Math.floor((vHi - vRow) / dvDx + 1e-9);
        if (a > xA) xA = a;
        if (b < xB) xB = b;
      } else if (dvDx < -1e-7) {
        const a = minX + Math.ceil((vHi - vRow) / dvDx - 1e-9);
        const b = minX + Math.floor((vLo - vRow) / dvDx + 1e-9);
        if (a > xA) xA = a;
        if (b < xB) xB = b;
      } else if (vRow < vLo || vRow > vHi) continue;
      if (xA > xB) continue;

      const skip = xA - minX;
      let uFp = Math.floor((uRow + duDx * skip + 0.5) * 65536);
      let vFp = Math.floor((vRow + dvDx * skip + 0.5) * 65536);
      let depth = dRow + ddDx * skip;
      if (!Number.isFinite(uFp) || !Number.isFinite(vFp)) continue;

      while (xA <= xB && (uFp < uMinFp || uFp > uMaxFp || vFp < vMinFp || vFp > vMaxFp)) {
        if (
          (uFp < uMinFp && duDxFp <= 0) || (uFp > uMaxFp && duDxFp >= 0) ||
          (vFp < vMinFp && dvDxFp <= 0) || (vFp > vMaxFp && dvDxFp >= 0)
        ) {
          xA = xB + 1;
          break;
        }
        xA++;
        uFp += duDxFp;
        vFp += dvDxFp;
        depth += ddDx;
      }
      while (xB >= xA) {
        const span = xB - xA;
        const uE = uFp + duDxFp * span;
        const vE = vFp + dvDxFp * span;
        if (uE >= uMinFp && uE <= uMaxFp && vE >= vMinFp && vE <= vMaxFp) break;
        xB--;
      }
      if (xA > xB) continue;

      const row = py * aw;
      const idxEnd = row + xB;
      if (vNorm) {
        for (let idx = row + xA; idx <= idxEnd; idx++, uFp += duDxFp, vFp += dvDxFp, depth += ddDx) {
          if (!(depth > zBuf[idx])) continue;
          const sid = voxId[sBase + (uFp >> 16) * strideU + (vFp >> 16) * strideV];
          if (!sid) continue;
          zBuf[idx] = depth;
          const ni = sid * 3;
          const ndl = vNorm[ni] * llx + vNorm[ni + 1] * lly + vNorm[ni + 2] * llz;
          const band = ndl > 0.52 ? 3 : ndl > 0.12 ? 2 : ndl > -0.34 ? 1 : 0;
          buf32[idx] = celLut[vPal[sid] * 5 + band];
          idBuf[idx] = fullId;
          emiBuf[idx] = 0;
        }
      } else {
        for (let idx = row + xA; idx <= idxEnd; idx++, uFp += duDxFp, vFp += dvDxFp, depth += ddDx) {
          if (!(depth > zBuf[idx])) continue;
          const sid = voxId[sBase + (uFp >> 16) * strideU + (vFp >> 16) * strideV];
          if (!sid) continue;
          zBuf[idx] = depth;
          buf32[idx] = celLut[vPal[sid] * 5 + flatBand];
          idBuf[idx] = fullId;
          emiBuf[idx] = 0;
        }
      }
    }
  }

  if (dMaxX >= dMinX) stage.markDirty(dMinX - 1, dMinY - 1, dMaxX + 1, dMaxY + 1);
}

export function drawVolumeInverse(
  stage: PixelStage,
  vol: VoxelVolume,
  inst: Omit<VolumeInstance, "vol">,
  ctx: {
    originX: number;
    originY: number;
    squash?: number;
    lift?: number;
    light: Light;
  },
): void {
  const { w, l, h, strideZ, sliceBounds, sliceNonEmpty, boundsXZ, nonEmptyXZ, boundsYZ, nonEmptyYZ } = vol;
  const { M, bx, by, bz, partId = 1 } = inst;
  const { originX, originY, squash = 0.68, lift = 1, light } = ctx;

  const detXY = M[0] * (M[4] * squash - M[7] * lift) - M[1] * (M[3] * squash - M[6] * lift);
  const detXZ = M[0] * (M[5] * squash - M[8] * lift) - M[2] * (M[3] * squash - M[6] * lift);
  const detYZ = M[1] * (M[5] * squash - M[8] * lift) - M[2] * (M[4] * squash - M[7] * lift);
  const aXY = Math.abs(detXY);
  const aXZ = Math.abs(detXZ);
  const aYZ = Math.abs(detYZ);

  if (aXY >= aXZ && aXY >= aYZ && aXY >= 0.16) {
    const zStep = Math.abs(M[2]) > 0.3 || Math.abs(M[5] * squash - M[8] * lift) > 0.94 ? 0.5 : 1;
    rasterSlicePlane(
      stage, vol, M, bx, by, bz, partId, originX, originY, squash, lift, light,
      0, 1, 2, h, zStep, 1, w, strideZ, sliceBounds, sliceNonEmpty,
    );
  } else if (aXZ >= aYZ && aXZ >= 0.16) {
    const yStep = Math.abs(M[1]) > 0.3 || Math.abs(M[4] * squash - M[7] * lift) > 0.94 ? 0.5 : 1;
    rasterSlicePlane(
      stage, vol, M, bx, by, bz, partId, originX, originY, squash, lift, light,
      0, 2, 1, l, yStep, 1, strideZ, w, boundsXZ, nonEmptyXZ,
    );
  } else if (aYZ >= 0.16) {
    const xStep = Math.abs(M[0]) > 0.3 || Math.abs(M[3] * squash - M[6] * lift) > 0.94 ? 0.5 : 1;
    rasterSlicePlane(
      stage, vol, M, bx, by, bz, partId, originX, originY, squash, lift, light,
      1, 2, 0, w, xStep, w, strideZ, 1, boundsYZ, nonEmptyYZ,
    );
  }
}

export function drawProjectedShadow(
  stage: PixelStage,
  instances: VolumeInstance[],
  {
    originX,
    originY,
    squash = 0.68,
    shiftX = 0.4,
    shiftY = 0.22,
    nearCol = packRgba(221, 217, 208),
    farCol = packRgba(234, 231, 224),
    dither = true,
  }: {
    originX: number;
    originY: number;
    squash?: number;
    shiftX?: number;
    shiftY?: number;
    nearCol?: number;
    farCol?: number;
    dither?: boolean;
  },
): void {
  const { aw, ah, buf32, shBuf } = stage;
  shBuf.fill(0);
  let sMinX = aw, sMinY = ah, sMaxX = -1, sMaxY = -1;

  for (let ii = 0; ii < instances.length; ii++) {
    const { vol, M, bx, by, bz } = instances[ii];
    const surf = vol.surf;
    const stride = surf.count > 2200 ? 2 : 1;
    for (let k = 0; k < surf.count; k += stride) {
      const lx = surf.x[k], ly = surf.y[k], lz = surf.z[k];
      const wx = bx + M[0] * lx + M[1] * ly + M[2] * lz;
      const wy = by + M[3] * lx + M[4] * ly + M[5] * lz;
      const wz = Math.max(0, bz + M[6] * lx + M[7] * ly + M[8] * lz);
      const sxp = Math.round(originX + wx + wz * shiftX);
      const syp = Math.round(originY + (wy + wz * shiftY) * squash);
      if (sxp >= 0 && sxp < aw && syp >= 0 && syp < ah) {
        const val = wz < 9 ? 2 : 1;
        const idx = syp * aw + sxp;
        if (val > shBuf[idx]) shBuf[idx] = val;
        if (sxp < sMinX) sMinX = sxp;
        if (sxp > sMaxX) sMaxX = sxp;
        if (syp < sMinY) sMinY = syp;
        if (syp > sMaxY) sMaxY = syp;
      }
    }
  }
  if (sMaxX < sMinX) return;

  for (let py = sMinY; py <= sMaxY; py++) {
    const row = py * aw;
    const bRow = (py & 3) << 2;
    for (let px = sMinX; px <= sMaxX; px++) {
      const v = shBuf[row + px];
      if (!v) continue;
      if (dither && BAYER4[bRow | (px & 3)] >= (v === 2 ? 12 : 8)) continue;
      buf32[row + px] = v === 2 ? nearCol : farCol;
    }
  }
  stage.markDirty(sMinX, sMinY, sMaxX, sMaxY);
}

export function applyOutlines(
  stage: PixelStage,
  {
    outlineCol = packRgba(20, 20, 19),
    creaseCol = packRgba(46, 45, 42),
    creaseDepth = 3.5,
  }: {
    outlineCol?: number;
    creaseCol?: number;
    creaseDepth?: number;
  } = {},
): void {
  const { aw, ah, buf32, zBuf, idBuf } = stage;
  const full = stage._dirtyAll;
  if (!full && (stage.dirtyX0 > stage.dirtyX1 || stage.dirtyY0 > stage.dirtyY1)) {
    return;
  }
  const y0 = full ? 1 : Math.max(1, stage.dirtyY0 - 1);
  const y1 = full ? ah - 2 : Math.min(ah - 2, stage.dirtyY1 + 1);
  const x0 = full ? 1 : Math.max(1, stage.dirtyX0 - 1);
  const x1 = full ? aw - 2 : Math.min(aw - 2, stage.dirtyX1 + 1);
  let oMinX = aw, oMinY = ah, oMaxX = -1, oMaxY = -1;

  for (let y = y0; y <= y1; y++) {
    const row = y * aw;
    for (let x = x0; x <= x1; x++) {
      const i = row + x;
      const id = idBuf[i];
      if (id === 0) {
        if (
          (idBuf[i - 1] || idBuf[i + 1] || idBuf[i - aw] || idBuf[i + aw]) &&
          buf32[i] !== outlineCol
        ) {
          buf32[i] = outlineCol;
          if (x < oMinX) oMinX = x;
          if (x > oMaxX) oMaxX = x;
          if (y < oMinY) oMinY = y;
          if (y > oMaxY) oMaxY = y;
        }
      } else {
        const pid = id >> 7;
        const nr = idBuf[i + 1];
        const nb = idBuf[i + aw];
        if (
          (nr && (nr >> 7) !== pid && zBuf[i] - zBuf[i + 1] > creaseDepth) ||
          (nb && (nb >> 7) !== pid && zBuf[i] - zBuf[i + aw] > creaseDepth)
        ) {
          buf32[i] = creaseCol;
        }
      }
    }
  }
  if (oMaxX >= oMinX) stage.markDirty(oMinX, oMinY, oMaxX, oMaxY);
}

export function composeHierarchy(
  parts: RigPartMeta[],
  stateByName: Record<string, RigPartState> = {},
  center: Vec3 = [0, 0, 0],
): Map<string, ResolvedPart> {
  const [rcx, rcy, rcz] = center;
  const byName = new Map(parts.map((p) => [p.name, p]));
  const resolved = new Map<string, ResolvedPart>();
  const visiting = new Set<string>();

  function solve(p: RigPartMeta): ResolvedPart {
    const cached = resolved.get(p.name);
    if (cached) return cached;
    if (visiting.has(p.name)) {
      return { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0], base: [0, 0, 0], visible: true };
    }
    visiting.add(p.name);
    const st = stateByName[p.name] ?? {};
    const visSelf = st.visible !== undefined ? Boolean(st.visible) : true;
    const deg = st.angleDeg !== undefined ? st.angleDeg : p.initialAngle ?? 0;
    let Rloc: Mat3 = p.axis
      ? rotAxis(p.axis, (deg * Math.PI) / 180)
      : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (st.rx || st.ry || st.rz) {
      Rloc = mul3(Rloc, rotXYZ(st.rx ?? 0, st.ry ?? 0, st.rz ?? 0));
    }
    const [px, py, pz] = p.pivot;
    const rp = mulVec3(Rloc, px, py, pz);
    const tloc: Vec3 = [
      px - rp[0] + (st.dx ?? 0),
      py - rp[1] + (st.dy ?? 0),
      pz - rp[2] + (st.dz ?? 0),
    ];
    let R = Rloc;
    let t = tloc;
    let vis = visSelf;
    const parentMeta = p.parent ? byName.get(p.parent) : undefined;
    if (parentMeta) {
      const par = solve(parentMeta);
      vis = vis && par.visible;
      R = mul3(par.R, Rloc);
      const rt = mulVec3(par.R, tloc[0], tloc[1], tloc[2]);
      t = [rt[0] + par.t[0], rt[1] + par.t[1], rt[2] + par.t[2]];
    }
    const ro = mulVec3(R, p.offset[0], p.offset[1], p.offset[2]);
    const base: Vec3 = [ro[0] + t[0] - rcx, ro[1] + t[1] - rcy, ro[2] + t[2] - rcz];
    const res: ResolvedPart = { R, t, base, visible: vis };
    resolved.set(p.name, res);
    visiting.delete(p.name);
    return res;
  }

  for (const p of parts) solve(p);
  return resolved;
}

/**
 * Copies the 1x art-pixel stage onto an offscreen canvas, then blits it to the display
 * canvas using an exact integer scale factor with smoothing disabled.
 */
export function blitStageToCanvas(
  stage: PixelStage,
  offscreen: HTMLCanvasElement,
  offCtx: CanvasRenderingContext2D,
  imageData: ImageData,
  displayCanvas: HTMLCanvasElement,
  containerW: number,
  containerH: number,
): number {
  const scale = Math.max(
    1,
    Math.floor(Math.min(containerW / stage.aw, containerH / stage.ah)),
  );
  const outW = stage.aw * scale;
  const outH = stage.ah * scale;

  if (offscreen.width !== stage.aw || offscreen.height !== stage.ah) {
    offscreen.width = stage.aw;
    offscreen.height = stage.ah;
  }
  new Uint32Array(imageData.data.buffer).set(stage.buf32);
  offCtx.putImageData(imageData, 0, 0);

  if (displayCanvas.width !== outW || displayCanvas.height !== outH) {
    displayCanvas.width = outW;
    displayCanvas.height = outH;
  }
  displayCanvas.style.width = `${outW}px`;
  displayCanvas.style.height = `${outH}px`;

  const ctx = displayCanvas.getContext("2d");
  if (!ctx) return scale;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(offscreen, 0, 0, outW, outH);
  return scale;
}
