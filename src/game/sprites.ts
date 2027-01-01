import {
  AnimalBehaviorState,
  BossId,
  CritterId,
  PropId,
  StructureId,
  TileId,
  WorldEntity,
} from './types';

export type SpriteKey =
  | TileId
  | PropId
  | StructureId
  | CritterId
  | BossId
  | 'player';

export interface PlaceholderStyle {
  bg: string;
  border?: string;
  accent?: string;
  trunkColor?: string;
  label?: string;
  /** Render inset ratio (0 = full tile, 0.15 = smaller box inside tile) */
  inset?: number;
}

export interface SpriteSheetRef {
  /** Path under /public, e.g. '/sprites/tiles.png' */
  src: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface SpriteDescriptor {
  id: SpriteKey;
  gridSize: 16 | 32;
  /** Height in tiles (1 = standard, 2 = 2 blocks tall like trees) */
  tileHeight?: number;
  placeholder: PlaceholderStyle;
  /** Fill this in later when you add 16-bit PNG sprite sheets! */
  sheet?: SpriteSheetRef;
}

export const SPRITE_REGISTRY: Record<SpriteKey, SpriteDescriptor> = {
  // Ground tiles (high-res 4x3 terrain.png)
  deep_water: {
    id: 'deep_water',
    gridSize: 16,
    placeholder: { bg: '#1d4ed8' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 192,
      sy: 64,
      sw: 64,
      sh: 64,
    },
  },
  water: {
    id: 'water',
    gridSize: 16,
    placeholder: { bg: '#3b82f6' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 128,
      sy: 64,
      sw: 64,
      sh: 64,
    },
  },
  sand: {
    id: 'sand',
    gridSize: 16,
    placeholder: { bg: '#fde68a', border: '#fcd34d' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 0,
      sy: 64,
      sw: 64,
      sh: 64,
    },
  },
  grass: {
    id: 'grass',
    gridSize: 16,
    placeholder: { bg: '#86efac', border: '#4ade80' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 0,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  lush_grass: {
    id: 'lush_grass',
    gridSize: 16,
    placeholder: { bg: '#4ade80', border: '#22c55e' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 64,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  forest_floor: {
    id: 'forest_floor',
    gridSize: 16,
    placeholder: { bg: '#16a34a', border: '#15803d' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 128,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  desert_sand: {
    id: 'desert_sand',
    gridSize: 16,
    placeholder: { bg: '#fbbf24' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 64,
      sy: 64,
      sw: 64,
      sh: 64,
    },
  },
  snow: {
    id: 'snow',
    gridSize: 16,
    placeholder: { bg: '#e0f2fe' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 0,
      sy: 128,
      sw: 64,
      sh: 64,
    },
  },
  ice: {
    id: 'ice',
    gridSize: 16,
    placeholder: { bg: '#7dd3fc' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 64,
      sy: 128,
      sw: 64,
      sh: 64,
    },
  },
  stone_path: {
    id: 'stone_path',
    gridSize: 16,
    placeholder: { bg: '#d6d3d1' },
    sheet: {
      src: '/sprites/terrain.png',
      sx: 192,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  wood_floor: {
    id: 'wood_floor',
    gridSize: 16,
    placeholder: { bg: '#8e5a30' },
    sheet: {
      src: '/sprites/modular/wood_floor.png',
      sx: 0,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },

  // Props (Trees are 2 blocks tall!)
  oak_tree: {
    id: 'oak_tree',
    gridSize: 16,
    tileHeight: 2,
    placeholder: {
      bg: '#15803d',
      border: '#14532d',
      trunkColor: '#78350f',
      label: 'OAK',
      inset: 0.08,
    },
    sheet: {
      src: '/sprites/oaktree.png',
      sx: 0,
      sy: 0,
      sw: 48,
      sh: 96,
    },
  },
  pine_tree: {
    id: 'pine_tree',
    gridSize: 16,
    tileHeight: 2,
    placeholder: {
      bg: '#166534',
      border: '#052e16',
      trunkColor: '#713f12',
      label: 'PINE',
      inset: 0.1,
    },
    sheet: {
      src: '/sprites/pinetree.png',
      sx: 0,
      sy: 0,
      sw: 48,
      sh: 96,
    },
  },
  snow_pine: {
    id: 'snow_pine',
    gridSize: 16,
    tileHeight: 2,
    placeholder: {
      bg: '#0f766e',
      border: '#f8fafc',
      trunkColor: '#57534e',
      accent: '#e2e8f0',
      label: 'SPINE',
      inset: 0.1,
    },
    sheet: {
      src: '/sprites/structures.png',
      sx: 0,
      sy: 32,
      sw: 32,
      sh: 64,
    },
  },
  flower_patch: {
    id: 'flower_patch',
    gridSize: 16,
    placeholder: {
      bg: '#f472b6',
      border: '#db2777',
      label: 'FLW',
      inset: 0.25,
    },
    sheet: {
      src: '/sprites/props_hd.png',
      sx: 64,
      sy: 64,
      sw: 64,
      sh: 64,
    },
  },
  berry_bush: {
    id: 'berry_bush',
    gridSize: 16,
    placeholder: {
      bg: '#22c55e',
      border: '#14532d',
      accent: '#ef4444',
      label: 'BRY',
      inset: 0.16,
    },
    sheet: {
      src: '/sprites/props_hd.png',
      sx: 192,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  mushroom: {
    id: 'mushroom',
    gridSize: 16,
    placeholder: {
      bg: '#ef4444',
      border: '#fef2f2',
      label: 'MSH',
      inset: 0.26,
    },
    sheet: {
      src: '/sprites/props_hd.png',
      sx: 0,
      sy: 64,
      sw: 64,
      sh: 64,
    },
  },
  cactus: {
    id: 'cactus',
    gridSize: 16,
    placeholder: {
      bg: '#16a34a',
      border: '#14532d',
      label: 'CAC',
      inset: 0.18,
    },
    sheet: {
      src: '/sprites/props_hd.png',
      sx: 0,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  rock: {
    id: 'rock',
    gridSize: 16,
    placeholder: {
      bg: '#78716c',
      border: '#44403c',
      label: 'RCK',
      inset: 0.2,
    },
    sheet: {
      src: '/sprites/props_hd.png',
      sx: 128,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },
  driftwood: {
    id: 'driftwood',
    gridSize: 16,
    placeholder: {
      bg: '#92400e',
      border: '#451a03',
      label: 'LOG',
      inset: 0.22,
    },
    sheet: {
      src: '/sprites/props_hd.png',
      sx: 64,
      sy: 0,
      sw: 64,
      sh: 64,
    },
  },

  // Structures
  cozy_cabin: {
    id: 'cozy_cabin',
    gridSize: 32,
    tileHeight: 2,
    placeholder: {
      bg: '#b45309',
      border: '#451a03',
      accent: '#fef08a',
      label: 'CABIN',
      inset: 0.04,
    },
    sheet: {
      src: '/sprites/structures.png',
      sx: 32,
      sy: 32,
      sw: 32,
      sh: 64,
    },
  },
  campfire: {
    id: 'campfire',
    gridSize: 16,
    placeholder: {
      bg: '#f97316',
      border: '#7c2d12',
      accent: '#fde047',
      label: 'FIRE',
      inset: 0.18,
    },
    sheet: {
      src: '/sprites/structures.png',
      sx: 0,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },
  log_wall: {
    id: 'log_wall',
    gridSize: 16,
    placeholder: { bg: '#704422', border: '#2a160a', label: 'WALL' },
    sheet: {
      src: '/sprites/modular/log_wall.png',
      sx: 0,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },
  wood_fence: {
    id: 'wood_fence',
    gridSize: 16,
    placeholder: { bg: '#905c30', border: '#2e180a', label: 'FENCE' },
    sheet: {
      src: '/sprites/modular/wood_fence.png',
      sx: 0,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },
  torch: {
    id: 'torch',
    gridSize: 16,
    placeholder: { bg: '#fb923c', border: '#7c2d12', label: 'TORCH' },
    sheet: {
      src: '/sprites/modular/torch.png',
      sx: 0,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    gridSize: 32,
    tileHeight: 2,
    placeholder: {
      bg: '#94a3b8',
      border: '#334155',
      accent: '#4ade80',
      label: 'RUIN',
      inset: 0.06,
    },
    sheet: {
      src: '/sprites/structures.png',
      sx: 64,
      sy: 32,
      sw: 32,
      sh: 64,
    },
  },
  forest_shrine: {
    id: 'forest_shrine',
    gridSize: 32,
    placeholder: {
      bg: '#d97706',
      border: '#78350f',
      accent: '#f43f5e',
      label: 'SHRN',
      inset: 0.08,
    },
    sheet: {
      src: '/sprites/structures.png',
      sx: 32,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },
  desert_oasis_well: {
    id: 'desert_oasis_well',
    gridSize: 32,
    placeholder: {
      bg: '#cbd5e1',
      border: '#475569',
      accent: '#38bdf8',
      label: 'WELL',
      inset: 0.08,
    },
    sheet: {
      src: '/sprites/structures.png',
      sx: 64,
      sy: 0,
      sw: 32,
      sh: 32,
    },
  },

  // Animals & Player (16x16)
  bunny: {
    id: 'bunny',
    gridSize: 16,
    placeholder: { bg: '#fdf2f8', border: '#ec4899', label: 'BNY', inset: 0.24 },
  },
  sheep: {
    id: 'sheep',
    gridSize: 16,
    placeholder: { bg: '#f8fafc', border: '#94a3b8', accent: '#334155', label: 'SHP', inset: 0.16 },
  },
  duck: {
    id: 'duck',
    gridSize: 16,
    placeholder: { bg: '#fde047', border: '#ca8a04', accent: '#f97316', label: 'DCK', inset: 0.24 },
  },
  snake: {
    id: 'snake',
    gridSize: 16,
    placeholder: { bg: '#65a30d', border: '#365314', accent: '#facc15', label: 'SNK', inset: 0.24 },
  },
  mongoose: {
    id: 'mongoose',
    gridSize: 16,
    placeholder: { bg: '#a8a29e', border: '#44403c', accent: '#ef4444', label: 'MNG', inset: 0.2 },
  },
  eagle: {
    id: 'eagle',
    gridSize: 16,
    placeholder: { bg: '#78350f', border: '#fef3c7', accent: '#f59e0b', label: 'EGL', inset: 0.16 },
  },
  fox: {
    id: 'fox',
    gridSize: 16,
    placeholder: { bg: '#ea580c', border: '#7c2d12', label: 'FOX', inset: 0.2 },
  },
  deer: {
    id: 'deer',
    gridSize: 16,
    placeholder: { bg: '#a16207', border: '#422006', label: 'DER', inset: 0.16 },
  },
  tiger: {
    id: 'tiger',
    gridSize: 16,
    placeholder: { bg: '#f97316', border: '#1c1917', accent: '#1c1917', label: 'TGR', inset: 0.12 },
  },
  boar: {
    id: 'boar',
    gridSize: 16,
    placeholder: { bg: '#57534e', border: '#292524', accent: '#fde68a', label: 'BOR', inset: 0.18 },
  },
  crab: {
    id: 'crab',
    gridSize: 16,
    placeholder: { bg: '#dc2626', border: '#7f1d1d', label: 'CRB', inset: 0.24 },
  },
  turtle: {
    id: 'turtle',
    gridSize: 16,
    placeholder: { bg: '#15803d', border: '#14532d', accent: '#86efac', label: 'TRT', inset: 0.18 },
  },
  seagull: {
    id: 'seagull',
    gridSize: 16,
    placeholder: { bg: '#f1f5f9', border: '#64748b', accent: '#f59e0b', label: 'GUL', inset: 0.2 },
  },
  desert_lizard: {
    id: 'desert_lizard',
    gridSize: 16,
    placeholder: { bg: '#84cc16', border: '#3f6212', label: 'LZD', inset: 0.24 },
  },
  camel: {
    id: 'camel',
    gridSize: 16,
    placeholder: { bg: '#d97706', border: '#78350f', label: 'CML', inset: 0.14 },
  },
  scorpion: {
    id: 'scorpion',
    gridSize: 16,
    placeholder: { bg: '#7c2d12', border: '#1c1917', accent: '#ef4444', label: 'SCR', inset: 0.24 },
  },
  snow_owl: {
    id: 'snow_owl',
    gridSize: 16,
    placeholder: { bg: '#f8fafc', border: '#64748b', label: 'OWL', inset: 0.22 },
  },
  arctic_fox: {
    id: 'arctic_fox',
    gridSize: 16,
    placeholder: { bg: '#e2e8f0', border: '#94a3b8', label: 'AFX', inset: 0.2 },
  },
  wolf: {
    id: 'wolf',
    gridSize: 16,
    placeholder: { bg: '#64748b', border: '#1e293b', accent: '#e2e8f0', label: 'WLF', inset: 0.16 },
  },
  penguin: {
    id: 'penguin',
    gridSize: 16,
    placeholder: { bg: '#0f172a', border: '#f8fafc', accent: '#fb923c', label: 'PNG', inset: 0.22 },
  },
  chimpanzee: {
    id: 'chimpanzee',
    gridSize: 16,
    placeholder: { bg: '#713f12', border: '#facc15', accent: '#fde68a', label: 'CHMP', inset: 0.18 },
  },
  // Bosses (rendered larger with gold/crimson borders)
  abyssal_shark: {
    id: 'abyssal_shark',
    gridSize: 32,
    placeholder: { bg: '#1e3a8a', border: '#facc15', accent: '#f8fafc', label: 'SHARK', inset: 0.04 },
  },
  giant_crocodile: {
    id: 'giant_crocodile',
    gridSize: 32,
    placeholder: { bg: '#14532d', border: '#facc15', accent: '#bef264', label: 'CROC', inset: 0.04 },
  },
  elder_tiger: {
    id: 'elder_tiger',
    gridSize: 32,
    placeholder: { bg: '#ea580c', border: '#facc15', accent: '#1c1917', label: 'ETGR', inset: 0.04 },
  },
  dune_lion: {
    id: 'dune_lion',
    gridSize: 32,
    placeholder: { bg: '#d97706', border: '#facc15', accent: '#fef08a', label: 'LION', inset: 0.04 },
  },
  frost_alpha_wolf: {
    id: 'frost_alpha_wolf',
    gridSize: 32,
    placeholder: { bg: '#475569', border: '#facc15', accent: '#e0f2fe', label: 'AWLF', inset: 0.04 },
  },
  sky_sovereign_eagle: {
    id: 'sky_sovereign_eagle',
    gridSize: 32,
    placeholder: { bg: '#78350f', border: '#facc15', accent: '#fde047', label: 'SEGL', inset: 0.04 },
  },
  apex_hunter: {
    id: 'apex_hunter',
    gridSize: 32,
    placeholder: { bg: '#991b1b', border: '#facc15', accent: '#fef08a', label: 'HUNTR', inset: 0.06 },
  },
  player: {
    id: 'player',
    gridSize: 16,
    placeholder: {
      bg: '#6366f1',
      border: '#1e1b4b',
      accent: '#fef08a',
      label: 'YOU',
      inset: 0.14,
    },
  },
};

const imageCache = new Map<string, HTMLImageElement>();

interface SmartCellRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

interface SmartGridData {
  cells: SmartCellRect[][];
  maxW: number;
  maxH: number;
}

const smartGridCache = new Map<string, SmartGridData>();

function findValleySplits(
  counts: Uint32Array,
  total: number,
  parts: number
): number[] {
  const splits = [0];
  for (let i = 1; i < parts; i++) {
    const expected = (i * total) / parts;
    const win = Math.max(3, Math.floor((total / parts) * 0.16));
    const lo = Math.max(splits[i - 1] + 4, Math.floor(expected - win));
    const hi = Math.min(total - (parts - i) * 4, Math.ceil(expected + win));

    let minVal = Infinity;
    for (let p = lo; p <= hi; p++) {
      if (counts[p] < minVal) minVal = counts[p];
    }

    // Pick the midpoint of the minimum-alpha gap closest to expected
    let bestPos = Math.round(expected);
    let bestDist = Infinity;
    let runStart = -1;
    for (let p = lo; p <= hi + 1; p++) {
      const isMin = p <= hi && counts[p] === minVal;
      if (isMin && runStart === -1) {
        runStart = p;
      } else if (!isMin && runStart !== -1) {
        const mid = Math.round((runStart + (p - 1)) / 2);
        const dist = Math.abs(mid - expected);
        if (dist < bestDist) {
          bestDist = dist;
          bestPos = mid;
        }
        runStart = -1;
      }
    }
    splits.push(bestPos);
  }
  splits.push(total);
  return splits;
}

function getSmartGrid(
  img: HTMLImageElement,
  cols: number,
  rows: number
): SmartGridData | null {
  const key = `${img.src}:${cols}x${rows}`;
  const cached = smartGridCache.get(key);
  if (cached) return cached;

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(img, 0, 0);
  const data = octx.getImageData(0, 0, w, h).data;

  // 1. Find horizontal row splits
  const rowCounts = new Uint32Array(h);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] > 16) cnt++;
    }
    rowCounts[y] = cnt;
  }
  const ySplits = findValleySplits(rowCounts, h, rows);

  // 2. Find global vertical column splits across the sheet so columns stay aligned
  const colCounts = new Uint32Array(w);
  for (let y = 0; y < h; y++) {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] > 16) colCounts[x]++;
    }
  }
  const xSplits = findValleySplits(colCounts, w, cols);

  // 3. Extract tight sprite bounds per cell
  const cells: SmartCellRect[][] = [];
  let maxW = 1;
  let maxH = 1;

  for (let r = 0; r < rows; r++) {
    const y0 = ySplits[r];
    const y1 = ySplits[r + 1];

    const rowCells: SmartCellRect[] = [];
    for (let c = 0; c < cols; c++) {
      const x0 = xSplits[c];
      const x1 = xSplits[c + 1];
      let minX = x1;
      let minY = y1;
      let maxX = x0 - 1;
      let maxY = y0 - 1;

      for (let y = y0; y < y1; y++) {
        const rowOff = y * w * 4;
        for (let x = x0; x < x1; x++) {
          if (data[rowOff + x * 4 + 3] > 16) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const sw = maxX >= minX ? maxX - minX + 1 : 0;
      const sh = maxY >= minY ? maxY - minY + 1 : 0;
      if (sw >= 10 && sh >= 10) {
        if (sw > maxW) maxW = sw;
        if (sh > maxH) maxH = sh;
        rowCells.push({ sx: minX, sy: minY, sw, sh });
      } else {
        rowCells.push({ sx: x0, sy: y0, sw: 0, sh: 0 });
      }
    }
    cells.push(rowCells);
  }

  const result: SmartGridData = { cells, maxW, maxH };
  smartGridCache.set(key, result);
  return result;
}

const propsHdCache = new Map<string, { cells: SmartCellRect[][]; maxDim: number }>();

function getPropsHdGrid(
  img: HTMLImageElement
): { cells: SmartCellRect[][]; maxDim: number } | null {
  const cached = propsHdCache.get(img.src);
  if (cached) return cached;

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(img, 0, 0);
  const data = octx.getImageData(0, 0, w, h).data;

  // Find vertical row bands
  const rowHasAlpha = new Uint8Array(h);
  for (let y = 0; y < h; y++) {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] > 16) {
        rowHasAlpha[y] = 1;
        break;
      }
    }
  }
  const rowBands: [number, number][] = [];
  let ry0 = -1;
  for (let y = 0; y <= h; y++) {
    const active = y < h && rowHasAlpha[y] === 1;
    if (active && ry0 === -1) ry0 = y;
    else if (!active && ry0 !== -1) {
      if (y - ry0 >= 8) rowBands.push([ry0, y]);
      ry0 = -1;
    }
  }

  const cells: SmartCellRect[][] = [];
  let maxDim = 1;

  for (const [y0, y1] of rowBands) {
    const colHasAlpha = new Uint8Array(w);
    for (let x = 0; x < w; x++) {
      for (let y = y0; y < y1; y++) {
        if (data[(y * w + x) * 4 + 3] > 16) {
          colHasAlpha[x] = 1;
          break;
        }
      }
    }

    // Bridge tiny <= 5px internal gaps (e.g. between cactus arms/flowers)
    const bands: [number, number][] = [];
    let xStart = -1;
    let gap = 0;
    for (let x = 0; x <= w; x++) {
      const active = x < w && colHasAlpha[x] === 1;
      if (active) {
        if (xStart === -1) xStart = x;
        gap = 0;
      } else if (xStart !== -1) {
        gap++;
        if (gap > 5 || x === w) {
          const xEnd = x - gap + 1;
          if (xEnd - xStart >= 8) bands.push([xStart, xEnd]);
          xStart = -1;
          gap = 0;
        }
      }
    }

    const rowCells: SmartCellRect[] = [];
    for (const [x0, x1] of bands) {
      let minX = x1;
      let minY = y1;
      let maxX = x0 - 1;
      let maxY = y0 - 1;
      for (let y = y0; y < y1; y++) {
        const rowOff = y * w * 4;
        for (let x = x0; x < x1; x++) {
          if (data[rowOff + x * 4 + 3] > 16) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const sw = maxX >= minX ? maxX - minX + 1 : 0;
      const sh = maxY >= minY ? maxY - minY + 1 : 0;
      if (sw > maxDim) maxDim = sw;
      if (sh > maxDim) maxDim = sh;
      rowCells.push({ sx: minX, sy: minY, sw, sh });
    }
    cells.push(rowCells);
  }

  const res = { cells, maxDim };
  propsHdCache.set(img.src, res);
  return res;
}

function getOrLoadImage(src: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

const terrainSwatchCache = new Map<string, SmartCellRect>();

function getTerrainSwatchRect(
  img: HTMLImageElement,
  col: number,
  row: number
): SmartCellRect | null {
  const key = `${img.src}:${col},${row}`;
  const cached = terrainSwatchCache.get(key);
  if (cached) return cached;

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(img, 0, 0);
  const data = octx.getImageData(0, 0, w, h).data;

  const cellW = Math.floor(w / 4);
  const cellH = Math.floor(h / 3);
  const x0 = col * cellW;
  const y0 = row * cellH;
  const x1 = col === 3 ? w : x0 + cellW;
  const y1 = row === 2 ? h : y0 + cellH;

  let minX = x1;
  let minY = y1;
  let maxX = x0 - 1;
  let maxY = y0 - 1;

  for (let y = y0; y < y1; y++) {
    const rowOff = y * w * 4;
    for (let x = x0; x < x1; x++) {
      const idx = rowOff + x * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      const isGutter = a <= 16 || (r > 246 && g > 246 && b > 246);
      if (!isGutter) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Inset by 2px so white anti-aliased gutter edges never show
  const inset = 2;
  const rect: SmartCellRect =
    maxX - minX > 12 && maxY - minY > 12
      ? {
        sx: minX + inset,
        sy: minY + inset,
        sw: maxX - minX + 1 - inset * 2,
        sh: maxY - minY + 1 - inset * 2,
      }
      : { sx: x0, sy: y0, sw: cellW, sh: cellH };

  terrainSwatchCache.set(key, rect);
  return rect;
}

const seamlessWaterCache = new Map<string, HTMLCanvasElement>();

function getSeamlessWaterCanvas(
  img: HTMLImageElement,
  tileId: TileId,
  col: number,
  row: number
): HTMLCanvasElement | null {
  const key = `water:${tileId}:${img.src}`;
  const cached = seamlessWaterCache.get(key);
  if (cached) return cached;

  const swatch = getTerrainSwatchRect(img, col, row);
  if (!swatch) return null;

  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.imageSmoothingEnabled = false;
  octx.drawImage(
    img,
    swatch.sx,
    swatch.sy,
    swatch.sw,
    swatch.sh,
    0,
    0,
    size,
    size
  );

  // Normalize per-row average brightness so vertical tiling has zero light/dark banding
  const imgData = octx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const rowAvgR = new Float32Array(size);
  const rowAvgG = new Float32Array(size);
  const rowAvgB = new Float32Array(size);
  let meanR = 0;
  let meanG = 0;
  let meanB = 0;

  for (let y = 0; y < size; y++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      sr += d[idx];
      sg += d[idx + 1];
      sb += d[idx + 2];
    }
    rowAvgR[y] = sr / size;
    rowAvgG[y] = sg / size;
    rowAvgB[y] = sb / size;
    meanR += rowAvgR[y];
    meanG += rowAvgG[y];
    meanB += rowAvgB[y];
  }
  meanR /= size;
  meanG /= size;
  meanB /= size;

  for (let y = 0; y < size; y++) {
    const dr = meanR - rowAvgR[y];
    const dg = meanG - rowAvgG[y];
    const db = meanB - rowAvgB[y];
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(d[idx] + dr)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(d[idx + 1] + dg)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(d[idx + 2] + db)));
    }
  }
  octx.putImageData(imgData, 0, 0);

  seamlessWaterCache.set(key, off);
  return off;
}

export function drawWaterWaveShimmer(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tileSizePx: number,
  tx: number,
  ty: number,
  timeSec: number,
  isDeep: boolean
): void {
  const phase = timeSec * 1.4 + tx * 0.85 + ty * 1.3;
  const wave1 = Math.sin(phase);
  const wave2 = Math.cos(phase * 0.8 + 1.7);
  const unit = Math.max(2, Math.round(tileSizePx * 0.04));

  ctx.save();
  ctx.fillStyle = isDeep
    ? 'rgba(125, 211, 252, 0.16)'
    : 'rgba(224, 242, 254, 0.24)';
  const w1 = Math.round(tileSizePx * 0.24);
  const x1 = Math.round(sx + tileSizePx * (0.28 + wave1 * 0.12));
  const y1 = Math.round(sy + tileSizePx * 0.28);
  ctx.fillRect(x1, y1, w1, unit);

  const w2 = Math.round(tileSizePx * 0.18);
  const x2 = Math.round(sx + tileSizePx * (0.52 + wave2 * 0.12));
  const y2 = Math.round(sy + tileSizePx * 0.68);
  ctx.fillRect(x2, y2, w2, unit);
  ctx.restore();
}

/**
 * Draws either the configured PNG sprite slice or the crisp rectangular placeholder.
 * Multi-tile-tall sprites (e.g. 2-block-tall trees) anchor at the bottom tile (px, py).
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  px: number,
  py: number,
  tileSizePx: number,
  showLabels = true,
  mirrorFlip?: { flipX: boolean; flipY: boolean }
): void {
  const desc = SPRITE_REGISTRY[key];
  if (!desc) return;

  const heightTiles = desc.tileHeight ?? 1;
  const drawTopY = py - (heightTiles - 1) * tileSizePx;
  const totalHeightPx = tileSizePx * heightTiles;

  if (key === 'flower_patch' && desc.sheet?.sw === 16) {
    // Crisp transparent wildflowers so the high-res terrain.png grass shows underneath
    const u = Math.max(2, Math.round(tileSizePx * 0.055));
    const flowers = [
      { ox: 0.28, oy: 0.34, petal: '#f43f5e', center: '#fde047' },
      { ox: 0.68, oy: 0.3, petal: '#facc15', center: '#f97316' },
      { ox: 0.46, oy: 0.66, petal: '#f8fafc', center: '#facc15' },
      { ox: 0.74, oy: 0.68, petal: '#ec4899', center: '#fef08a' },
    ];
    for (const f of flowers) {
      const fx = Math.round(px + f.ox * tileSizePx);
      const fy = Math.round(py + f.oy * tileSizePx);
      ctx.fillStyle = '#166534';
      ctx.fillRect(fx - u, fy + u, u * 2, u);
      ctx.fillStyle = f.petal;
      ctx.fillRect(fx - u, fy - u, u * 2, u * 2);
      ctx.fillStyle = f.center;
      ctx.fillRect(fx - Math.floor(u / 2), fy - Math.floor(u / 2), u, u);
    }
    return;
  }

  if (desc.sheet) {
    const img = getOrLoadImage(desc.sheet.src);
    if (img) {
      let sx = desc.sheet.sx;
      let sy = desc.sheet.sy;
      let sw = desc.sheet.sw;
      let sh = desc.sheet.sh;
      if (desc.sheet.src === '/sprites/props_hd.png') {
        const col = Math.round(sx / 64);
        const row = Math.round(sy / 64);
        const pGrid = getPropsHdGrid(img);
        const cell = pGrid?.cells[row]?.[col];
        if (cell && pGrid && cell.sw > 0 && cell.sh > 0) {
          const fitScale = (tileSizePx * 0.84) / Math.max(pGrid.maxDim, 1);
          const dw = Math.round(cell.sw * fitScale);
          const dh = Math.round(cell.sh * fitScale);
          const dx = Math.round(px + (tileSizePx - dw) / 2);
          const dy = Math.round(drawTopY + totalHeightPx * 0.9 - dh);
          ctx.drawImage(img, cell.sx, cell.sy, cell.sw, cell.sh, dx, dy, dw, dh);
          return;
        }
      }
      if (desc.sheet.src === '/sprites/terrain.png') {
        const col = Math.round(sx / 64);
        const row = Math.round(sy / 64);
        if (key === 'water' || key === 'deep_water') {
          const waterCanvas = getSeamlessWaterCanvas(img, key, col, row);
          if (waterCanvas) {
            if (mirrorFlip && (mirrorFlip.flipX || mirrorFlip.flipY)) {
              ctx.save();
              ctx.translate(
                mirrorFlip.flipX ? px + tileSizePx : px,
                mirrorFlip.flipY ? drawTopY + totalHeightPx : drawTopY
              );
              ctx.scale(mirrorFlip.flipX ? -1 : 1, mirrorFlip.flipY ? -1 : 1);
              ctx.drawImage(waterCanvas, 0, 0, tileSizePx, totalHeightPx);
              ctx.restore();
            } else {
              ctx.drawImage(waterCanvas, px, drawTopY, tileSizePx, totalHeightPx);
            }
            return;
          }
        }
        const swatch = getTerrainSwatchRect(img, col, row);
        if (swatch) {
          sx = swatch.sx;
          sy = swatch.sy;
          sw = swatch.sw;
          sh = swatch.sh;
        }
      }
      ctx.drawImage(
        img,
        sx,
        sy,
        sw,
        sh,
        px,
        drawTopY,
        tileSizePx,
        totalHeightPx
      );
      return;
    }
  }

  const { bg, border, accent, trunkColor, label, inset = 0 } = desc.placeholder;
  const pad = Math.floor(tileSizePx * inset);
  const x = Math.floor(px + pad);
  const w = Math.max(4, Math.floor(tileSizePx - pad * 2));

  if (heightTiles >= 2 && trunkColor) {
    // 2-block-tall tree placeholder: trunk in bottom tile + taller canopy above
    const trunkW = Math.max(6, Math.floor(w * 0.36));
    const trunkX = Math.floor(px + tileSizePx / 2 - trunkW / 2);
    const trunkY = Math.floor(py + tileSizePx * 0.28);
    const trunkH = Math.floor(tileSizePx * 0.68);

    ctx.fillStyle = trunkColor;
    ctx.fillRect(trunkX, trunkY, trunkW, trunkH);

    const canopyY = Math.floor(drawTopY + pad);
    const canopyH = Math.floor(totalHeightPx * 0.68);
    ctx.fillStyle = bg;
    ctx.fillRect(x, canopyY, w, canopyH);

    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(1, Math.floor(tileSizePx / 24));
      ctx.strokeRect(x + 0.5, canopyY + 0.5, w - 1, canopyH - 1);
    }

    if (showLabels && label && tileSizePx >= 28) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = `bold ${Math.max(8, Math.floor(tileSizePx * 0.22))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w / 2, canopyY + canopyH / 2);
    }
    return;
  }

  const y = Math.floor(drawTopY + pad);
  const h = Math.max(4, Math.floor(totalHeightPx - pad * 2));

  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(1, Math.floor(tileSizePx / 24));
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  if (accent) {
    const dotSize = Math.max(3, Math.floor(w * 0.26));
    ctx.fillStyle = accent;
    ctx.fillRect(
      x + Math.floor(w / 2 - dotSize / 2),
      y + Math.floor(h * 0.18),
      dotSize,
      dotSize
    );
  }

  if (showLabels && label && tileSizePx >= 28) {
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${Math.max(8, Math.floor(tileSizePx * 0.22))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h * 0.65);
  }
}

const silhouetteCache = new Map<string, HTMLCanvasElement>();

function getSilhouetteImage(img: HTMLImageElement): HTMLCanvasElement | null {
  if (!img.complete || img.naturalWidth === 0) return null;
  const cached = silhouetteCache.get(img.src);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = img.naturalWidth;
  off.height = img.naturalHeight;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = '#090d16';
  octx.fillRect(0, 0, off.width, off.height);

  silhouetteCache.set(img.src, off);
  return off;
}

function drawProjectedSilhouette(
  ctx: CanvasRenderingContext2D,
  sil: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  baseX: number,
  baseY: number,
  drawW: number,
  drawH: number,
  shadow: { offsetX: number; offsetY: number; scaleX: number; alpha: number },
  flipX = false
): void {
  const skewX = -shadow.offsetX * 1.55;
  const squashY = -0.36;
  ctx.save();
  ctx.globalAlpha = shadow.alpha;
  ctx.transform(1, 0, skewX, squashY, baseX, baseY);
  if (flipX) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(sil, sx, sy, sw, sh, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();
}

export function drawForegroundShadow(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSizePx: number,
  shadow: { offsetX: number; offsetY: number; scaleX: number; alpha: number },
  widthScale = 1,
  heightTiles = 1
): void {
  const tallMult = heightTiles > 1 ? 1.28 : 1;
  const cx = px + tileSizePx * (0.5 + shadow.offsetX * tallMult);
  const cy = py + tileSizePx * (0.88 + shadow.offsetY);
  const rx = Math.max(4, tileSizePx * 0.34 * widthScale * shadow.scaleX * (heightTiles > 1 ? 1.15 : 1));
  const ry = Math.max(2, tileSizePx * 0.13 * widthScale);

  ctx.save();
  ctx.fillStyle = `rgba(10, 15, 28, ${shadow.alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpriteShadow(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  px: number,
  py: number,
  tileSizePx: number,
  shadow: { offsetX: number; offsetY: number; scaleX: number; alpha: number }
): void {
  const desc = SPRITE_REGISTRY[key];
  if (!desc) return;
  const heightTiles = desc.tileHeight ?? 1;
  if (desc.sheet) {
    const img = getOrLoadImage(desc.sheet.src);
    const sil = img ? getSilhouetteImage(img) : null;
    if (img && sil) {
      if (desc.sheet.src === '/sprites/props_hd.png') {
        const col = Math.round(desc.sheet.sx / 64);
        const row = Math.round(desc.sheet.sy / 64);
        const pGrid = getPropsHdGrid(img);
        const cell = pGrid?.cells[row]?.[col];
        if (cell && pGrid && cell.sw > 0 && cell.sh > 0) {
          const fitScale = (tileSizePx * 0.84) / Math.max(pGrid.maxDim, 1);
          const dw = Math.round(cell.sw * fitScale);
          const dh = Math.round(cell.sh * fitScale);
          drawProjectedSilhouette(
            ctx,
            sil,
            cell.sx,
            cell.sy,
            cell.sw,
            cell.sh,
            px + tileSizePx / 2,
            py + tileSizePx * 0.84,
            dw,
            dh,
            shadow
          );
          return;
        }
      }
      drawProjectedSilhouette(
        ctx,
        sil,
        desc.sheet.sx,
        desc.sheet.sy,
        desc.sheet.sw,
        desc.sheet.sh,
        px + tileSizePx / 2,
        py + tileSizePx * 0.85,
        tileSizePx,
        tileSizePx * heightTiles,
        shadow
      );
      return;
    }
  }
  drawForegroundShadow(ctx, px, py, tileSizePx, shadow, 0.85, heightTiles);
}

export function drawPlayerShadow(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSizePx: number,
  facing: 'up' | 'down' | 'left' | 'right',
  moving: boolean,
  timeSec: number,
  shadow: { offsetX: number; offsetY: number; scaleX: number; alpha: number },
  moveSrc = '/sprites/player_move.png',
  scaleFactor = 1
): void {
  const img = getOrLoadImage(moveSrc);
  const sil = img ? getSilhouetteImage(img) : null;
  if (!sil || !img) {
    drawForegroundShadow(ctx, px, py, tileSizePx, shadow, 0.82 * scaleFactor, 1);
    return;
  }
  const drawSize = Math.round(tileSizePx * 1.12 * scaleFactor);
  const drawX = Math.round(px + (tileSizePx - drawSize) / 2);
  const drawY = Math.round(py + tileSizePx - drawSize);
  const dirRow =
    facing === 'down' ? 0 : facing === 'left' ? 1 : facing === 'right' ? 2 : 3;
  const row = moving ? dirRow : 4;
  const col = moving ? Math.floor(timeSec * 10) % 6 : dirRow;
  const smartGrid = getSmartGrid(img, 6, 5);
  const cell = smartGrid?.cells[row]?.[col];

  if (cell && smartGrid && cell.sw >= 10 && cell.sh >= 10) {
    const fitScale = drawSize / Math.max(smartGrid.maxW, smartGrid.maxH, 1);
    const dw = Math.round(cell.sw * fitScale);
    const dh = Math.round(cell.sh * fitScale);
    drawProjectedSilhouette(
      ctx,
      sil,
      cell.sx,
      cell.sy,
      cell.sw,
      cell.sh,
      drawX + drawSize / 2,
      drawY + drawSize * 0.87,
      dw,
      dh,
      shadow
    );
  } else {
    const frameW = Math.floor(img.naturalWidth / 6) || 128;
    const frameH = Math.floor(img.naturalHeight / 5) || 128;
    drawProjectedSilhouette(
      ctx,
      sil,
      col * frameW,
      row * frameH,
      frameW,
      frameH,
      drawX + drawSize / 2,
      drawY + drawSize * 0.87,
      drawSize,
      drawSize,
      shadow
    );
  }
}

export function drawSwimRipple(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSizePx: number,
  timeSec: number
): void {
  const cx = px + tileSizePx / 2;
  const cy = py + tileSizePx * 0.72;
  const pulse = (Math.sin(timeSec * 5) + 1) * 0.5;
  const rx = tileSizePx * (0.34 + pulse * 0.08);
  const ry = tileSizePx * (0.14 + pulse * 0.04);

  ctx.save();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export interface NeighborTiles {
  up: TileId;
  down: TileId;
  left: TileId;
  right: TileId;
  upLeft?: TileId;
  upRight?: TileId;
  downLeft?: TileId;
  downRight?: TileId;
}

const isWaterTile = (t: TileId) => t === 'water' || t === 'deep_water';

const TILE_LAYER_PRIORITY: Record<TileId, number> = {
  deep_water: 1,
  water: 2,
  sand: 3,
  desert_sand: 4,
  forest_floor: 5,
  lush_grass: 6,
  grass: 7,
  snow: 8,
  ice: 8,
  stone_path: 9,
  wood_floor: 9,
};

const ditherEdgeCache = new Map<string, HTMLCanvasElement>();

function getDitheredMask(
  side: 'up' | 'down' | 'left' | 'right'
): HTMLCanvasElement | null {
  const key = `mask:${side}`;
  const existing = ditherEdgeCache.get(key);
  if (existing) return existing;

  const maskImg = getOrLoadImage('/sprites/transition_mask.png');
  if (!maskImg) return null;

  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // In transition_mask.png, white is at the bottom and black is at the top.
  // Rotate/flip so the white (opaque) edge always sits on the shared border (`side`).
  octx.save();
  octx.imageSmoothingEnabled = false;
  if (side === 'down') {
    octx.drawImage(maskImg, 0, 0, size, size);
  } else if (side === 'up') {
    octx.translate(0, size);
    octx.scale(1, -1);
    octx.drawImage(maskImg, 0, 0, size, size);
  } else if (side === 'right') {
    octx.translate(size / 2, size / 2);
    octx.rotate(-Math.PI / 2);
    octx.drawImage(maskImg, -size / 2, -size / 2, size, size);
  } else {
    octx.translate(size / 2, size / 2);
    octx.rotate(Math.PI / 2);
    octx.drawImage(maskImg, -size / 2, -size / 2, size, size);
  }
  octx.restore();

  // Convert grayscale luminance (black=transparent, white=opaque) into alpha channel
  const imgData = octx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    // Keep crisp threshold/alpha from user's mask texture
    d[i] = 255;
    d[i + 1] = 255;
    d[i + 2] = 255;
    d[i + 3] = lum < 24 ? 0 : lum;
  }
  octx.putImageData(imgData, 0, 0);

  ditherEdgeCache.set(key, off);
  return off;
}

function getDitheredCornerMask(
  vSide: 'up' | 'down',
  hSide: 'left' | 'right'
): HTMLCanvasElement | null {
  const key = `corner:${vSide}:${hSide}`;
  const existing = ditherEdgeCache.get(key);
  if (existing) return existing;

  const mV = getDitheredMask(vSide);
  const mH = getDitheredMask(hSide);
  if (!mV || !mH) return null;

  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.imageSmoothingEnabled = false;
  octx.drawImage(mV, 0, 0, size, size);
  octx.globalCompositeOperation = 'destination-in';
  octx.drawImage(mH, 0, 0, size, size);

  ditherEdgeCache.set(key, off);
  return off;
}

function drawMaskedNeighbor(
  ctx: CanvasRenderingContext2D,
  neighborTile: TileId,
  mask: HTMLCanvasElement,
  cacheKey: string,
  sx: number,
  sy: number,
  tileSizePx: number
): void {
  const desc = SPRITE_REGISTRY[neighborTile];
  if (!desc?.sheet) return;
  const img = getOrLoadImage(desc.sheet.src);
  if (!img) return;

  let masked = ditherEdgeCache.get(cacheKey);
  if (!masked) {
    let srcX = desc.sheet.sx;
    let srcY = desc.sheet.sy;
    let srcW = desc.sheet.sw;
    let srcH = desc.sheet.sh;
    if (desc.sheet.src === '/sprites/terrain.png') {
      const col = Math.round(srcX / 64);
      const row = Math.round(srcY / 64);
      const swatch = getTerrainSwatchRect(img, col, row);
      if (swatch) {
        srcX = swatch.sx;
        srcY = swatch.sy;
        srcW = swatch.sw;
        srcH = swatch.sh;
      }
    }

    const out = document.createElement('canvas');
    out.width = 64;
    out.height = 64;
    const octx = out.getContext('2d');
    if (!octx) return;

    octx.imageSmoothingEnabled = false;
    octx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, 64, 64);
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(mask, 0, 0, 64, 64);

    ditherEdgeCache.set(cacheKey, out);
    masked = out;
  }

  ctx.drawImage(masked, sx, sy, tileSizePx, tileSizePx);
}

function drawTexturedDitherEdge(
  ctx: CanvasRenderingContext2D,
  neighborTile: TileId,
  sx: number,
  sy: number,
  tileSizePx: number,
  side: 'up' | 'down' | 'left' | 'right'
): void {
  const mask = getDitheredMask(side);
  if (!mask) return;
  drawMaskedNeighbor(
    ctx,
    neighborTile,
    mask,
    `edge:${neighborTile}:${side}`,
    sx,
    sy,
    tileSizePx
  );
}

/**
 * Draws pixel-dithered textured transitions between differing adjacent terrain
 * tiles and shoreline foam (never between identical tiles).
 */
export function drawTileTransitions(
  ctx: CanvasRenderingContext2D,
  tileId: TileId,
  sx: number,
  sy: number,
  tileSizePx: number,
  n: NeighborTiles
): void {
  const sides: { side: 'up' | 'down' | 'left' | 'right'; neighbor: TileId }[] = [
    { side: 'up', neighbor: n.up },
    { side: 'down', neighbor: n.down },
    { side: 'left', neighbor: n.left },
    { side: 'right', neighbor: n.right },
  ];

  // 1. Pixel-dithered shoreline foam where water meets land
  if (isWaterTile(tileId)) {
    for (const { side, neighbor } of sides) {
      if (!isWaterTile(neighbor)) {
        const mask = getDitheredMask(side);
        if (mask) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.drawImage(mask, sx, sy, tileSizePx, tileSizePx);
          ctx.restore();
        }
      } else if (tileId === 'deep_water' && neighbor === 'water') {
        drawTexturedDitherEdge(ctx, 'water', sx, sy, tileSizePx, side);
      }
    }
    const waterDiagCorners: {
      diag?: TileId;
      vAdj: TileId;
      hAdj: TileId;
      vSide: 'up' | 'down';
      hSide: 'left' | 'right';
    }[] = [
      { diag: n.upLeft, vAdj: n.up, hAdj: n.left, vSide: 'up', hSide: 'left' },
      { diag: n.upRight, vAdj: n.up, hAdj: n.right, vSide: 'up', hSide: 'right' },
      { diag: n.downLeft, vAdj: n.down, hAdj: n.left, vSide: 'down', hSide: 'left' },
      { diag: n.downRight, vAdj: n.down, hAdj: n.right, vSide: 'down', hSide: 'right' },
    ];
    for (const c of waterDiagCorners) {
      if (
        c.diag &&
        !isWaterTile(c.diag) &&
        isWaterTile(c.vAdj) &&
        isWaterTile(c.hAdj)
      ) {
        const cMask = getDitheredCornerMask(c.vSide, c.hSide);
        if (cMask) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.drawImage(cMask, sx, sy, tileSizePx, tileSizePx);
          ctx.restore();
        }
      }
    }
    return;
  }

  // 2. Pixel-dithered textured scatter from higher-priority differing neighbor
  const selfPriority = TILE_LAYER_PRIORITY[tileId];
  for (const { side, neighbor } of sides) {
    if (neighbor === tileId) continue;
    if (TILE_LAYER_PRIORITY[neighbor] > selfPriority) {
      drawTexturedDitherEdge(ctx, neighbor, sx, sy, tileSizePx, side);
    }
  }

  // 3. Diagonal corner dither where only the corner neighbor has higher priority
  const diagCorners: {
    diag?: TileId;
    vAdj: TileId;
    hAdj: TileId;
    vSide: 'up' | 'down';
    hSide: 'left' | 'right';
  }[] = [
      { diag: n.upLeft, vAdj: n.up, hAdj: n.left, vSide: 'up', hSide: 'left' },
      { diag: n.upRight, vAdj: n.up, hAdj: n.right, vSide: 'up', hSide: 'right' },
      { diag: n.downLeft, vAdj: n.down, hAdj: n.left, vSide: 'down', hSide: 'left' },
      { diag: n.downRight, vAdj: n.down, hAdj: n.right, vSide: 'down', hSide: 'right' },
    ];
  for (const c of diagCorners) {
    if (!c.diag || c.diag === tileId) continue;
    if (
      c.vAdj !== c.diag &&
      c.hAdj !== c.diag &&
      TILE_LAYER_PRIORITY[c.diag] > selfPriority
    ) {
      const cMask = getDitheredCornerMask(c.vSide, c.hSide);
      if (cMask) {
        drawMaskedNeighbor(
          ctx,
          c.diag,
          cMask,
          `corner:${c.diag}:${c.vSide}:${c.hSide}`,
          sx,
          sy,
          tileSizePx
        );
      }
    }
  }
}

export function drawAnimalOverlays(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSizePx: number,
  ent: WorldEntity
): void {
  const scale = getEntityScale(ent.kind);
  const cx = px + tileSizePx / 2;
  let topY = py - Math.round((scale - 1) * tileSizePx) - 3;

  // HP bar if damaged
  if (ent.hp < ent.maxHp) {
    const barW = Math.floor(tileSizePx * 0.78);
    const barX = Math.floor(cx - barW / 2);
    const ratio = Math.max(0, ent.hp / ent.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(barX - 1, topY - 5, barW + 2, 5);
    ctx.fillStyle = ent.tamed ? '#22c55e' : '#ef4444';
    ctx.fillRect(barX, topY - 4, Math.floor(barW * ratio), 3);
    topY -= 7;
  }

  // Friendship bar if partially befriended or tamed
  if (ent.tamed) {
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    const text = '♥ TAMED';
    const tw = ctx.measureText(text).width + 6;
    ctx.fillRect(cx - tw / 2, topY - 11, tw, 11);
    ctx.fillStyle = '#f472b6';
    ctx.fillText(text, cx, topY - 1);
    ctx.restore();
    return;
  }

  if (ent.friendship > 0) {
    const barW = Math.floor(tileSizePx * 0.78);
    const barX = Math.floor(cx - barW / 2);
    const ratio = Math.min(1, ent.friendship / 100);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(barX - 1, topY - 5, barW + 2, 5);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(barX, topY - 4, Math.floor(barW * ratio), 3);
    topY -= 7;
  }

  // Villager / Tribe / Companion badge
  if ((ent.isVillager || ent.isTribe || ent.isCompanion || ent.faction === 'tribe') && ent.villagerRole) {
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    const text = ent.isCompanion ? `♥ ${ent.name}` : ent.villagerRole;
    const tw = ctx.measureText(text).width + 8;
    ctx.fillRect(cx - tw / 2, topY - 11, tw, 11);
    ctx.fillStyle = ent.isCompanion
      ? '#f9a8d4'
      : ent.isTribe
        ? '#f87171'
        : ent.faction === 'tribe'
          ? '#fbbf24'
          : '#86efac';
    ctx.fillText(text, cx, topY - 1);
    ctx.restore();
    return;
  }

  // Boss special attack telegraph ring
  if (ent.isBoss && ent.specialTelegraph && ent.specialTelegraph > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      cx,
      py + tileSizePx * 0.55,
      tileSizePx * (0.65 + (0.75 - ent.specialTelegraph) * 0.6),
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Boss crown label
  if (ent.isBoss) {
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    const text =
      ent.specialTelegraph && ent.specialTelegraph > 0
        ? '⚠️ LUNGE!'
        : '👑 BOSS';
    const tw = ctx.measureText(text).width + 6;
    ctx.fillRect(cx - tw / 2, topY - 11, tw, 11);
    ctx.fillStyle =
      ent.specialTelegraph && ent.specialTelegraph > 0 ? '#f87171' : '#facc15';
    ctx.fillText(text, cx, topY - 1);
    ctx.restore();
    return;
  }

  // Behavior badge
  const badgeMap: Partial<
    Record<AnimalBehaviorState, { text: string; color: string }>
  > = {
    ambush: { text: 'AMBUSH', color: '#f59e0b' },
    chase: { text: 'HUNT', color: '#ef4444' },
    flee: { text: 'FLEE', color: '#38bdf8' },
    attack_player: { text: 'HOSTILE', color: '#f43f5e' },
  };
  const badge = badgeMap[ent.state];
  if (badge) {
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    const tw = ctx.measureText(badge.text).width + 6;
    ctx.fillRect(cx - tw / 2, topY - 11, tw, 11);
    ctx.fillStyle = badge.color;
    ctx.fillText(badge.text, cx, topY - 1);
    ctx.restore();
  }
}

export function drawToolSwing(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSizePx: number,
  facing: 'up' | 'down' | 'left' | 'right',
  progress: number,
  color = '248, 250, 252'
): void {
  const cx = px + tileSizePx / 2;
  const cy = py + tileSizePx / 2;
  const angleMap = {
    right: 0,
    down: Math.PI / 2,
    left: Math.PI,
    up: -Math.PI / 2,
  };
  const baseAngle = angleMap[facing];
  const r = tileSizePx * 0.72;

  ctx.save();
  ctx.strokeStyle = `rgba(${color}, ${1 - progress * 0.7})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, baseAngle - 0.85, baseAngle + 0.85);
  ctx.stroke();
  ctx.restore();
}

export interface PlayerAnimState {
  facing: 'up' | 'down' | 'left' | 'right';
  moving: boolean;
  swimming: boolean;
  swinging: boolean;
  timeSec: number;
}

/**
 * Draws an animated 6x5 human sprite sheet (player, villager, or tribe warrior)
 * using smart-grid trimming and optional attack sheet.
 */
export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSizePx: number,
  anim: PlayerAnimState,
  showLabels = true,
  moveSrc = '/sprites/player_move.png',
  attackSrc = '/sprites/player_attack.png',
  swimSrc = '/sprites/player_swim.png',
  scaleFactor = 1
): void {
  const baseImg = getOrLoadImage(moveSrc);
  const attackImg = anim.swinging ? getOrLoadImage(attackSrc) : null;
  const swimImg =
    anim.swimming && !anim.swinging && swimSrc
      ? getOrLoadImage(swimSrc)
      : null;
  const img = attackImg ?? swimImg ?? baseImg;
  if (!img) {
    drawSprite(ctx, 'player', px, py, tileSizePx, showLabels);
    return;
  }

  const drawSize = Math.round(tileSizePx * 1.12 * scaleFactor);
  const drawX = Math.round(px + (tileSizePx - drawSize) / 2);
  const bobY = anim.swimming
    ? Math.round(
        Math.sin(anim.timeSec * 4) * Math.max(1.5, tileSizePx * 0.03)
      )
    : 0;
  const drawY = Math.round(py + tileSizePx - drawSize) + bobY;

  const dirRow =
    anim.facing === 'down'
      ? 0
      : anim.facing === 'left'
        ? 1
        : anim.facing === 'right'
          ? 2
          : 3;

  let row = 4;
  let col = dirRow;
  if (attackImg && anim.swinging) {
    row = dirRow;
    col = Math.floor(anim.timeSec * 12) % 6;
  } else if (swimImg && anim.swimming) {
    if (anim.moving) {
      row = dirRow;
      col = Math.floor(anim.timeSec * 8) % 6;
    } else {
      row = 4;
      col = dirRow;
    }
  } else if (anim.moving || anim.swimming) {
    row = dirRow;
    col = Math.floor(anim.timeSec * (anim.swimming ? 6 : 10)) % 6;
  }

  const smartGrid = getSmartGrid(img, 6, 5);
  const cell = smartGrid?.cells[row]?.[col];

  ctx.save();
  if (anim.swimming && !swimImg) {
    // Submerge lower legs underwater when no dedicated swim sheet is used
    ctx.beginPath();
    ctx.rect(drawX, drawY, drawSize, Math.round(drawSize * 0.72));
    ctx.clip();
  }
  if (cell && smartGrid && cell.sw >= 10 && cell.sh >= 10) {
    const fitScale = drawSize / Math.max(smartGrid.maxW, smartGrid.maxH, 1);
    const dw = Math.round(cell.sw * fitScale);
    const dh = Math.round(cell.sh * fitScale);
    const dx = Math.round(drawX + (drawSize - dw) / 2);
    const dy = Math.round(
      swimImg
        ? drawY + (drawSize - dh) * 0.75
        : drawY + drawSize - dh
    );
    ctx.drawImage(img, cell.sx, cell.sy, cell.sw, cell.sh, dx, dy, dw, dh);
  } else {
    const frameW = Math.floor(img.naturalWidth / 6) || 128;
    const frameH = Math.floor(img.naturalHeight / 5) || 128;
    ctx.drawImage(
      img,
      col * frameW,
      row * frameH,
      frameW,
      frameH,
      drawX,
      drawY,
      drawSize,
      drawSize
    );
  }
  ctx.restore();
}

interface AnimatedSheetConfig {
  src: string;
  attackSrc?: string;
  cols: number;
  rows: number;
  layout: 'tiger_4x4' | 'grid_8x5' | 'grid_6x5';
  hoverIdle?: boolean;
}

const ANIMATED_ENTITY_SHEETS: Partial<Record<SpriteKey, AnimatedSheetConfig>> = {
  tiger: {
    src: '/sprites/tiger_move.png',
    attackSrc: '/sprites/tiger_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  elder_tiger: {
    src: '/sprites/tiger_move.png',
    attackSrc: '/sprites/tiger_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  eagle: {
    src: '/sprites/eagle_move.png',
    attackSrc: '/sprites/eagle_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
    hoverIdle: true,
  },
  sky_sovereign_eagle: {
    src: '/sprites/eagle_move.png',
    attackSrc: '/sprites/eagle_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
    hoverIdle: true,
  },
  snake: {
    src: '/sprites/snake_move.png',
    attackSrc: '/sprites/snake_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  apex_hunter: {
    src: '/sprites/apex_hunter_move.png',
    attackSrc: '/sprites/apex_hunter_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  deer: {
    src: '/sprites/deer.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  boar: {
    src: '/sprites/boar_move.png',
    attackSrc: '/sprites/boar_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  fox: {
    src: '/sprites/fox_move.png',
    attackSrc: '/sprites/fox_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  mongoose: {
    src: '/sprites/mongoose_move.png',
    attackSrc: '/sprites/mongoose_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  chimpanzee: {
    src: '/sprites/chimpanzee_move.png',
    attackSrc: '/sprites/chimpanzee_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  wolf: {
    src: '/sprites/wolf_move.png',
    attackSrc: '/sprites/wolf_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  frost_alpha_wolf: {
    src: '/sprites/frost_alpha_wolf_move.png',
    attackSrc: '/sprites/frost_alpha_wolf_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  abyssal_shark: {
    src: '/sprites/abyssal_shark_move.png',
    attackSrc: '/sprites/abyssal_shark_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  giant_crocodile: {
    src: '/sprites/giant_crocodile_move.png',
    attackSrc: '/sprites/giant_crocodile_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  dune_lion: {
    src: '/sprites/dune_lion_move.png',
    attackSrc: '/sprites/dune_lion_attack.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  scorpion: {
    src: '/sprites/scorpion.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  sheep: {
    src: '/sprites/sheep.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  bunny: {
    src: '/sprites/bunny.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  duck: {
    src: '/sprites/duck.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  crab: {
    src: '/sprites/crab.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  turtle: {
    src: '/sprites/turtle.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  seagull: {
    src: '/sprites/seagull.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
    hoverIdle: true,
  },
  camel: {
    src: '/sprites/camel.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  desert_lizard: {
    src: '/sprites/lizard.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  arctic_fox: {
    src: '/sprites/artic_fox.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
  snow_owl: {
    src: '/sprites/owl.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
    hoverIdle: true,
  },
  penguin: {
    src: '/sprites/penguin.png',
    cols: 6,
    rows: 5,
    layout: 'grid_6x5',
  },
};

const ENTITY_RENDER_SCALE: Partial<Record<SpriteKey, number>> = {
  bunny: 0.8,
  crab: 0.78,
  desert_lizard: 0.85,
  scorpion: 0.85,
  deer: 1.15,
  wolf: 1.15,
  camel: 1.35,
  tiger: 1.38,
  elder_tiger: 1.75,
  abyssal_shark: 1.7,
  giant_crocodile: 1.65,
  dune_lion: 1.55,
  frost_alpha_wolf: 1.5,
  sky_sovereign_eagle: 1.5,
  apex_hunter: 1.25,
};

export function hasAnimatedSheet(key: SpriteKey): boolean {
  return Boolean(ANIMATED_ENTITY_SHEETS[key]);
}

export function getAnimatedSheetInfo(key: SpriteKey): AnimatedSheetConfig | null {
  return ANIMATED_ENTITY_SHEETS[key] ?? null;
}

export function getEntityScale(key: SpriteKey): number {
  return ENTITY_RENDER_SCALE[key] ?? 1.0;
}

/**
 * Draws an animated 4x4 sprite sheet for animals/bosses if configured,
 * otherwise falls back to the static sprite or rectangular placeholder.
 */
const AQUATIC_CREATURES = new Set<SpriteKey>([
  'abyssal_shark',
  'giant_crocodile',
  'duck',
  'turtle',
  'penguin',
  'crab',
]);

export function drawEntitySprite(
  ctx: CanvasRenderingContext2D,
  ent: WorldEntity,
  px: number,
  py: number,
  tileSizePx: number,
  timeSec: number,
  showLabels = true,
  shadowOnly?: { offsetX: number; offsetY: number; scaleX: number; alpha: number },
  inWater = false
): void {
  if (ent.isVillager || ent.isTribe || ent.isCompanion) {
    const moveSrc = ent.isCompanion
      ? '/sprites/lyra_move.png'
      : ent.isTribe
      ? '/sprites/tribe_move.png'
      : '/sprites/villager_move.png';
    const attackSrc = ent.isCompanion
      ? '/sprites/lyra_attack.png'
      : ent.isTribe
      ? '/sprites/tribe_attack.png'
      : '/sprites/villager_attack.png';
    const swimSrc = ent.isCompanion ? '/sprites/lyra_swim.png' : '';
    const scaleFactor = ent.isCompanion ? 0.84 : 1;
    const isAttacking =
      ent.state === 'chase' || ent.state === 'attack_player';
    const isMoving = ent.state === 'wander' || isAttacking;
    if (shadowOnly) {
      drawPlayerShadow(
        ctx,
        px,
        py,
        tileSizePx,
        ent.facing,
        isMoving,
        timeSec,
        shadowOnly,
        moveSrc,
        scaleFactor
      );
      return;
    }
    drawPlayerSprite(
      ctx,
      px,
      py,
      tileSizePx,
      {
        facing: ent.facing,
        moving: isMoving,
        swimming: inWater,
        swinging: isAttacking,
        timeSec,
      },
      showLabels,
      moveSrc,
      attackSrc,
      swimSrc,
      scaleFactor
    );
    return;
  }

  const scale = getEntityScale(ent.kind);
  const drawSize = Math.round(tileSizePx * scale);
  const drawX = Math.round(px + (tileSizePx - drawSize) / 2);
  const submergeLand = inWater && !shadowOnly && !AQUATIC_CREATURES.has(ent.kind);
  const bobY = submergeLand
    ? Math.round(
        Math.sin(timeSec * 4.5 + ent.x + ent.y) *
          Math.max(1.5, tileSizePx * 0.035)
      )
    : 0;
  const drawY = Math.round(py + tileSizePx - drawSize) + bobY;

  const sheetCfg = ANIMATED_ENTITY_SHEETS[ent.kind];
  const baseImg = sheetCfg ? getOrLoadImage(sheetCfg.src) : null;
  if (!baseImg || !sheetCfg) {
    if (shadowOnly) {
      drawSpriteShadow(ctx, ent.kind, drawX, drawY, drawSize, shadowOnly);
      return;
    }
    drawSprite(ctx, ent.kind, drawX, drawY, drawSize, showLabels);
    return;
  }

  const useAttackSheet =
    Boolean(sheetCfg.attackSrc) &&
    (ent.state === 'ambush' ||
      ent.state === 'chase' ||
      ent.state === 'attack_player');
  const attackImg =
    useAttackSheet && sheetCfg.attackSrc
      ? getOrLoadImage(sheetCfg.attackSrc)
      : null;
  const img = attackImg ?? baseImg;

  const frameW = Math.floor(img.naturalWidth / sheetCfg.cols) || 64;
  const frameH = Math.floor(img.naturalHeight / sheetCfg.rows) || 64;

  let col = 0;
  let row = 0;
  let flipX = false;

  if (sheetCfg.layout === 'grid_8x5') {
    const dirRow =
      ent.facing === 'down'
        ? 0
        : ent.facing === 'left'
          ? 1
          : ent.facing === 'right'
            ? 2
            : 3;

    if (ent.state === 'rest') {
      row = 4;
      col = 4 + (Math.floor(timeSec * 2) % 2);
    } else if (ent.state === 'ambush') {
      row = 4;
      col = 6 + (Math.floor(timeSec * 4) % 2);
    } else if (ent.state === 'chase' || ent.state === 'attack_player') {
      row = dirRow;
      col = 4 + (Math.floor(timeSec * 10) % 4);
    } else if (ent.tamed && ent.state === 'follow_player') {
      const isMoving = Math.abs(ent.vx) >= 0.05 || Math.abs(ent.vy) >= 0.05;
      row = dirRow;
      col = Math.floor(timeSec * (isMoving ? 9 : 5)) % 4;
    } else {
      const isMoving = ent.state === 'wander' || ent.state === 'flee';
      row = dirRow;
      col = Math.floor(timeSec * (isMoving ? 9 : 5)) % 4;
    }
  } else if (sheetCfg.layout === 'grid_6x5') {
    const dirRow =
      ent.facing === 'down'
        ? 0
        : ent.facing === 'left'
          ? 1
          : ent.facing === 'right'
            ? 2
            : 3;

    if (ent.state === 'rest') {
      row = 4;
      col = dirRow;
    } else if (ent.state === 'ambush') {
      row = 4;
      col = attackImg ? Math.floor(timeSec * 6) % 4 : dirRow;
    } else if (ent.state === 'chase' || ent.state === 'attack_player') {
      row = dirRow;
      col = Math.floor(timeSec * 12) % 6;
    } else if (ent.tamed && ent.state === 'follow_player') {
      const isMoving = Math.abs(ent.vx) >= 0.05 || Math.abs(ent.vy) >= 0.05;
      if (isMoving || sheetCfg.hoverIdle) {
        row = dirRow;
        col = Math.floor(timeSec * (isMoving ? 10 : 6)) % 6;
      } else {
        row = 4;
        col = dirRow;
      }
    } else {
      const isMoving = ent.state === 'wander' || ent.state === 'flee';
      if (isMoving || sheetCfg.hoverIdle) {
        row = dirRow;
        col = Math.floor(timeSec * (isMoving ? 10 : 6)) % 6;
      } else {
        row = 4;
        col = dirRow;
      }
    }
  } else if (ent.state === 'ambush') {
    row = 3;
    col = 0;
    flipX = ent.facing === 'right';
  } else if (ent.state === 'rest') {
    row = 3;
    col = 2;
  } else if (ent.state === 'chase' || ent.state === 'attack_player') {
    if (Math.floor(timeSec * 6) % 2 === 0) {
      row = 3;
      col = 1;
      flipX = ent.facing === 'right';
    } else {
      if (ent.facing === 'down') row = 0;
      else if (ent.facing === 'up') row = 1;
      else {
        row = 2;
        flipX = ent.facing === 'right';
      }
      col = Math.floor(timeSec * 10) % 4;
    }
  } else if (ent.tamed && ent.state === 'follow_player') {
    // Sitting calmly when tamed, or walking when moving
    if (Math.abs(ent.vx) < 0.05 && Math.abs(ent.vy) < 0.05) {
      row = 3;
      col = 3;
    } else {
      if (ent.facing === 'down') row = 0;
      else if (ent.facing === 'up') row = 1;
      else {
        row = 2;
        flipX = ent.facing === 'right';
      }
      col = Math.floor(timeSec * 8) % 4;
    }
  } else {
    if (ent.facing === 'down') row = 0;
    else if (ent.facing === 'up') row = 1;
    else {
      row = 2;
      flipX = ent.facing === 'right';
    }
    const isMoving = ent.state === 'wander' || ent.state === 'flee';
    col = isMoving ? Math.floor(timeSec * 8) % 4 : 0;
  }

  const smartGrid =
    sheetCfg.layout === 'grid_6x5' || sheetCfg.layout === 'grid_8x5'
      ? getSmartGrid(img, sheetCfg.cols, sheetCfg.rows)
      : null;
  let cell = smartGrid?.cells[row]?.[col];
  if (smartGrid && (!cell || cell.sw < 10 || cell.sh < 10)) {
    const fallbackDir =
      ent.facing === 'down' ? 0 : ent.facing === 'left' ? 1 : ent.facing === 'right' ? 2 : 3;
    const candidates = [
      smartGrid.cells[row]?.[0],
      smartGrid.cells[4]?.[fallbackDir],
      smartGrid.cells[0]?.[0],
    ];
    cell = candidates.find((c) => c && c.sw >= 10 && c.sh >= 10) ?? cell;
  }

  if (shadowOnly) {
    const sil = getSilhouetteImage(img);
    if (sil) {
      if (cell && smartGrid && cell.sw >= 10 && cell.sh >= 10) {
        const fitScale = drawSize / Math.max(smartGrid.maxW, smartGrid.maxH, 1);
        const dw = Math.round(cell.sw * fitScale);
        const dh = Math.round(cell.sh * fitScale);
        drawProjectedSilhouette(
          ctx,
          sil,
          cell.sx,
          cell.sy,
          cell.sw,
          cell.sh,
          drawX + drawSize / 2,
          drawY + drawSize * 0.88,
          dw,
          dh,
          shadowOnly,
          flipX
        );
      } else {
        drawProjectedSilhouette(
          ctx,
          sil,
          col * frameW,
          row * frameH,
          frameW,
          frameH,
          drawX + drawSize / 2,
          drawY + drawSize * 0.88,
          drawSize,
          drawSize,
          shadowOnly,
          flipX
        );
      }
    }
    return;
  }

  ctx.save();
  if (submergeLand) {
    ctx.beginPath();
    ctx.rect(drawX, drawY, drawSize, Math.round(drawSize * 0.72));
    ctx.clip();
  }
  if (cell && smartGrid && cell.sw >= 10 && cell.sh >= 10) {
    const fitScale = drawSize / Math.max(smartGrid.maxW, smartGrid.maxH, 1);
    const dw = Math.round(cell.sw * fitScale);
    const dh = Math.round(cell.sh * fitScale);
    const dx = Math.round(drawX + (drawSize - dw) / 2);
    const dy = Math.round(drawY + drawSize - dh);
    ctx.drawImage(img, cell.sx, cell.sy, cell.sw, cell.sh, dx, dy, dw, dh);
  } else {
    const sx = col * frameW;
    const sy = row * frameH;
    if (flipX) {
      ctx.translate(drawX + drawSize, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, frameW, frameH, 0, 0, drawSize, drawSize);
    } else {
      ctx.drawImage(img, sx, sy, frameW, frameH, drawX, drawY, drawSize, drawSize);
    }
  }
  ctx.restore();
}
