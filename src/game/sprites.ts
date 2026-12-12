import { CritterId, PropId, StructureId, TileId } from './types';

export type SpriteKey =
  | TileId
  | PropId
  | StructureId
  | CritterId
  | 'player';

export interface PlaceholderStyle {
  bg: string;
  border?: string;
  accent?: string;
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
  placeholder: PlaceholderStyle;
  /** Fill this in later when you add 16-bit PNG sprite sheets! */
  sheet?: SpriteSheetRef;
}

export const SPRITE_REGISTRY: Record<SpriteKey, SpriteDescriptor> = {
  // Ground tiles (16x16)
  deep_water: {
    id: 'deep_water',
    gridSize: 16,
    placeholder: { bg: '#1d4ed8', border: '#1e40af' },
  },
  water: {
    id: 'water',
    gridSize: 16,
    placeholder: { bg: '#3b82f6', border: '#2563eb' },
  },
  sand: {
    id: 'sand',
    gridSize: 16,
    placeholder: { bg: '#fde68a', border: '#fcd34d' },
  },
  grass: {
    id: 'grass',
    gridSize: 16,
    placeholder: { bg: '#86efac', border: '#4ade80' },
  },
  lush_grass: {
    id: 'lush_grass',
    gridSize: 16,
    placeholder: { bg: '#4ade80', border: '#22c55e' },
  },
  forest_floor: {
    id: 'forest_floor',
    gridSize: 16,
    placeholder: { bg: '#16a34a', border: '#15803d' },
  },
  desert_sand: {
    id: 'desert_sand',
    gridSize: 16,
    placeholder: { bg: '#fbbf24', border: '#f59e0b' },
  },
  snow: {
    id: 'snow',
    gridSize: 16,
    placeholder: { bg: '#e0f2fe', border: '#bae6fd' },
  },
  ice: {
    id: 'ice',
    gridSize: 16,
    placeholder: { bg: '#7dd3fc', border: '#38bdf8' },
  },
  stone_path: {
    id: 'stone_path',
    gridSize: 16,
    placeholder: { bg: '#d6d3d1', border: '#a8a29e' },
  },

  // Props (16x16)
  oak_tree: {
    id: 'oak_tree',
    gridSize: 16,
    placeholder: {
      bg: '#15803d',
      border: '#14532d',
      accent: '#78350f',
      label: 'OAK',
      inset: 0.1,
    },
  },
  pine_tree: {
    id: 'pine_tree',
    gridSize: 16,
    placeholder: {
      bg: '#166534',
      border: '#052e16',
      accent: '#713f12',
      label: 'PINE',
      inset: 0.12,
    },
  },
  snow_pine: {
    id: 'snow_pine',
    gridSize: 16,
    placeholder: {
      bg: '#0f766e',
      border: '#f8fafc',
      accent: '#e2e8f0',
      label: 'SPINE',
      inset: 0.12,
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
  },

  // Structures (32x32 logical / rendered slightly larger)
  cozy_cabin: {
    id: 'cozy_cabin',
    gridSize: 32,
    placeholder: {
      bg: '#b45309',
      border: '#451a03',
      accent: '#fef08a',
      label: 'CABIN',
      inset: 0.04,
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
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    gridSize: 32,
    placeholder: {
      bg: '#94a3b8',
      border: '#334155',
      accent: '#4ade80',
      label: 'RUIN',
      inset: 0.06,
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
  },

  // Critters & Player (16x16)
  bunny: {
    id: 'bunny',
    gridSize: 16,
    placeholder: {
      bg: '#fdf2f8',
      border: '#ec4899',
      label: 'BNY',
      inset: 0.22,
    },
  },
  fox: {
    id: 'fox',
    gridSize: 16,
    placeholder: {
      bg: '#ea580c',
      border: '#7c2d12',
      label: 'FOX',
      inset: 0.2,
    },
  },
  deer: {
    id: 'deer',
    gridSize: 16,
    placeholder: {
      bg: '#a16207',
      border: '#422006',
      label: 'DER',
      inset: 0.16,
    },
  },
  crab: {
    id: 'crab',
    gridSize: 16,
    placeholder: {
      bg: '#dc2626',
      border: '#7f1d1d',
      label: 'CRB',
      inset: 0.24,
    },
  },
  snow_owl: {
    id: 'snow_owl',
    gridSize: 16,
    placeholder: {
      bg: '#f8fafc',
      border: '#64748b',
      label: 'OWL',
      inset: 0.22,
    },
  },
  desert_lizard: {
    id: 'desert_lizard',
    gridSize: 16,
    placeholder: {
      bg: '#84cc16',
      border: '#3f6212',
      label: 'LZD',
      inset: 0.24,
    },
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

/**
 * Draws either the configured PNG sprite slice or the crisp rectangular placeholder.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  px: number,
  py: number,
  tileSizePx: number,
  showLabels = true
): void {
  const desc = SPRITE_REGISTRY[key];
  if (!desc) return;

  if (desc.sheet) {
    const img = getOrLoadImage(desc.sheet.src);
    if (img) {
      ctx.drawImage(
        img,
        desc.sheet.sx,
        desc.sheet.sy,
        desc.sheet.sw,
        desc.sheet.sh,
        px,
        py,
        tileSizePx,
        tileSizePx
      );
      return;
    }
  }

  const { bg, border, accent, label, inset = 0 } = desc.placeholder;
  const pad = Math.floor(tileSizePx * inset);
  const x = Math.floor(px + pad);
  const y = Math.floor(py + pad);
  const size = Math.max(4, Math.floor(tileSizePx - pad * 2));

  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(1, Math.floor(tileSizePx / 24));
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  }

  if (accent) {
    const dotSize = Math.max(3, Math.floor(size * 0.26));
    ctx.fillStyle = accent;
    ctx.fillRect(
      x + Math.floor(size / 2 - dotSize / 2),
      y + Math.floor(size * 0.18),
      dotSize,
      dotSize
    );
  }

  if (showLabels && label && tileSizePx >= 28) {
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${Math.max(8, Math.floor(tileSizePx * 0.22))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + size / 2, y + size * 0.65);
  }
}
