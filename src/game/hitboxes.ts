import { BOSS_CATALOG } from './bosses';

export interface HitboxRect {
  /** Offset from tile/entity center in tile units (-0.5..0.5) */
  offsetX: number;
  /** Offset from tile/entity center in tile units (-0.5..0.5) */
  offsetY: number;
  /** Half-width in tile units */
  halfW: number;
  /** Half-height in tile units */
  halfH: number;
}

const STORAGE_KEY = 'trailbit_dev_hitboxes_v1';

const DEFAULT_HITBOXES: Record<string, HitboxRect> = {
  'oak_tree': { offsetX: 0, offsetY: 0.04, halfW: 0.1, halfH: 0.4 },
  'pine_tree': { offsetX: 0, offsetY: 0, halfW: 0.08, halfH: 0.5 },
  'rock': { offsetX: 0, offsetY: 0.12, halfW: 0.3, halfH: 0.28 },
  'cactus': { offsetX: 0, offsetY: -0.02, halfW: 0.28, halfH: 0.42 },
  'tiger:down': { offsetX: 0, offsetY: -0.02, halfW: 0.24, halfH: 0.52 },
  'tiger:left': { offsetX: -0.06, offsetY: 0.22, halfW: 0.6, halfH: 0.28 },
  'tiger:right': { offsetX: 0.14, offsetY: 0.22, halfW: 0.54, halfH: 0.28 },
  'tiger:up': { offsetX: 0.02, offsetY: -0.1, halfW: 0.24, halfH: 0.5 },
  'berry_bush': { offsetX: 0, offsetY: 0.08, halfW: 0.34, halfH: 0.3 },
  'driftwood': { offsetX: 0, offsetY: 0.16, halfW: 0.36, halfH: 0.24 },
  'flower_patch': { offsetX: 0, offsetY: 0.18, halfW: 0.28, halfH: 0.32 },
  'mushroom': { offsetX: 0.02, offsetY: 0.2, halfW: 0.26, halfH: 0.22 },
  'player:down': { offsetX: 0, offsetY: 0.04, halfW: 0.24, halfH: 0.4 },
  'player:left': { offsetX: 0, offsetY: 0.06, halfW: 0.26, halfH: 0.4 },
  'player:right': { offsetX: 0, offsetY: 0.06, halfW: 0.26, halfH: 0.4 },
  'player:up': { offsetX: 0, offsetY: 0.04, halfW: 0.24, halfH: 0.38 },
};

let overrideCache: Record<string, HitboxRect> | null = null;

function loadOverrides(): Record<string, HitboxRect> {
  if (overrideCache) return overrideCache;
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    overrideCache = raw ? (JSON.parse(raw) as Record<string, HitboxRect>) : {};
  } catch {
    overrideCache = {};
  }
  return overrideCache;
}

function saveOverrides(map: Record<string, HitboxRect>): void {
  overrideCache = map;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export type HitboxFacing = 'up' | 'down' | 'left' | 'right';

export function getDefaultHitbox(key: string, facing?: HitboxFacing): HitboxRect {
  if (DEFAULT_HITBOXES[key]) return { ...DEFAULT_HITBOXES[key] };
  const isSide = facing === 'left' || facing === 'right';
  if (key in BOSS_CATALOG) {
    return isSide
      ? { offsetX: 0, offsetY: 0.08, halfW: 0.42, halfH: 0.26 }
      : { offsetX: 0, offsetY: 0.06, halfW: 0.3, halfH: 0.34 };
  }
  return isSide
    ? { offsetX: 0, offsetY: 0.06, halfW: 0.34, halfH: 0.22 }
    : { offsetX: 0, offsetY: 0.04, halfW: 0.24, halfH: 0.28 };
}

function makeHitboxKey(key: string, facing?: HitboxFacing): string {
  return facing ? `${key}:${facing}` : key;
}

export function getHitbox(key: string, facing?: HitboxFacing): HitboxRect {
  const overrides = loadOverrides();
  if (facing) {
    const dirKey = makeHitboxKey(key, facing);
    if (overrides[dirKey]) return overrides[dirKey];
  }
  if (overrides[key]) return overrides[key];
  return getDefaultHitbox(key, facing);
}

export function setHitbox(
  key: string,
  rect: HitboxRect,
  facing?: HitboxFacing
): void {
  const storageKey = makeHitboxKey(key, facing);
  const map = { ...loadOverrides(), [storageKey]: rect };
  saveOverrides(map);
}

export function resetHitbox(key: string, facing?: HitboxFacing): HitboxRect {
  const map = { ...loadOverrides() };
  delete map[makeHitboxKey(key, facing)];
  saveOverrides(map);
  return getDefaultHitbox(key, facing);
}

export function getAllHitboxOverrides(): Record<string, HitboxRect> {
  return { ...loadOverrides() };
}

export function boxesOverlap(
  ax: number,
  ay: number,
  a: HitboxRect,
  bx: number,
  by: number,
  b: HitboxRect
): boolean {
  const aMinX = ax + a.offsetX - a.halfW;
  const aMaxX = ax + a.offsetX + a.halfW;
  const aMinY = ay + a.offsetY - a.halfH;
  const aMaxY = ay + a.offsetY + a.halfH;

  const bMinX = bx + b.offsetX - b.halfW;
  const bMaxX = bx + b.offsetX + b.halfW;
  const bMinY = by + b.offsetY - b.halfH;
  const bMaxY = by + b.offsetY + b.halfH;

  return aMinX < bMaxX && aMaxX > bMinX && aMinY < bMaxY && aMaxY > bMinY;
}
