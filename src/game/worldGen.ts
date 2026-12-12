import { classifyBiome, CRITTER_CATALOG } from './biomes';
import { fbm2D, hash2D, hashString, mulberry32 } from './noise';
import {
  BiomeId,
  Chunk,
  CritterId,
  PropId,
  StructureId,
  TileId,
  WorldEntity,
  WorldTile,
} from './types';

export const CHUNK_SIZE = 16;

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunk(wx: number, wy: number): {
  cx: number;
  cy: number;
  lx: number;
  ly: number;
} {
  const cx = Math.floor(wx / CHUNK_SIZE);
  const cy = Math.floor(wy / CHUNK_SIZE);
  const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return { cx, cy, lx, ly };
}

function pickGroundTile(
  biome: BiomeId,
  elevation: number,
  detail: number
): { tile: TileId; solid: boolean } {
  switch (biome) {
    case 'ocean':
      return elevation < 0.25
        ? { tile: 'deep_water', solid: true }
        : { tile: 'water', solid: true };
    case 'beach':
      return { tile: 'sand', solid: false };
    case 'meadow':
      return detail > 0.58
        ? { tile: 'lush_grass', solid: false }
        : { tile: 'grass', solid: false };
    case 'forest':
      return detail > 0.62
        ? { tile: 'forest_floor', solid: false }
        : { tile: 'lush_grass', solid: false };
    case 'desert':
      return { tile: 'desert_sand', solid: false };
    case 'snowy_woods':
      return detail > 0.78
        ? { tile: 'ice', solid: false }
        : { tile: 'snow', solid: false };
  }
}

function pickProp(
  biome: BiomeId,
  r1: number,
  r2: number
): { prop: PropId | null; solid: boolean } {
  switch (biome) {
    case 'ocean':
      return { prop: null, solid: false };
    case 'beach':
      if (r1 < 0.03) return { prop: 'driftwood', solid: true };
      if (r1 < 0.05) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
    case 'meadow':
      if (r1 < 0.04) return { prop: 'oak_tree', solid: true };
      if (r1 < 0.13) return { prop: 'flower_patch', solid: false };
      if (r1 < 0.15) return { prop: 'berry_bush', solid: true };
      if (r1 < 0.165) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
    case 'forest':
      if (r1 < 0.19) {
        return r2 > 0.45
          ? { prop: 'oak_tree', solid: true }
          : { prop: 'pine_tree', solid: true };
      }
      if (r1 < 0.24) return { prop: 'berry_bush', solid: true };
      if (r1 < 0.28) return { prop: 'mushroom', solid: false };
      if (r1 < 0.30) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
    case 'desert':
      if (r1 < 0.045) return { prop: 'cactus', solid: true };
      if (r1 < 0.075) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
    case 'snowy_woods':
      if (r1 < 0.16) return { prop: 'snow_pine', solid: true };
      if (r1 < 0.19) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
  }
}

function pickStructureForBiome(biome: BiomeId, roll: number): StructureId | null {
  switch (biome) {
    case 'meadow':
      return roll < 0.55 ? 'cozy_cabin' : 'campfire';
    case 'forest':
      return roll < 0.55 ? 'forest_shrine' : 'ancient_ruins';
    case 'desert':
      return roll < 0.65 ? 'desert_oasis_well' : 'ancient_ruins';
    case 'snowy_woods':
      return roll < 0.6 ? 'cozy_cabin' : 'campfire';
    case 'beach':
      return roll < 0.7 ? 'campfire' : null;
    case 'ocean':
      return null;
  }
}

function pickCritterForBiome(biome: BiomeId, roll: number): CritterId | null {
  switch (biome) {
    case 'meadow':
      return roll < 0.7 ? 'bunny' : 'fox';
    case 'forest':
      return roll < 0.5 ? 'fox' : 'deer';
    case 'beach':
      return 'crab';
    case 'desert':
      return 'desert_lizard';
    case 'snowy_woods':
      return 'snow_owl';
    case 'ocean':
      return null;
  }
}

export class InfiniteWorldGenerator {
  readonly seedStr: string;
  readonly seedNum: number;
  private chunkCache = new Map<string, Chunk>();

  constructor(seedStr: string) {
    this.seedStr = seedStr.trim() || 'cozy-meadow';
    this.seedNum = hashString(this.seedStr);
  }

  sampleTileAt(wx: number, wy: number): WorldTile {
    const elevation = fbm2D(wx, wy, this.seedNum + 11, {
      octaves: 4,
      scale: 0.022,
    });
    const moisture = fbm2D(wx + 500, wy - 500, this.seedNum + 37, {
      octaves: 3,
      scale: 0.016,
    });
    const temperature = fbm2D(wx - 800, wy + 800, this.seedNum + 73, {
      octaves: 3,
      scale: 0.014,
    });
    const detail = hash2D(wx, wy, this.seedNum + 101);

    const biome = classifyBiome(elevation, moisture, temperature);
    const ground = pickGroundTile(biome, elevation, detail);

    const r1 = hash2D(wx, wy, this.seedNum + 211);
    const r2 = hash2D(wx, wy, this.seedNum + 307);
    const propPick = pickProp(biome, r1, r2);

    return {
      x: wx,
      y: wy,
      biome,
      tile: ground.tile,
      prop: propPick.prop,
      structure: null,
      solid: ground.solid || propPick.solid,
    };
  }

  getChunk(cx: number, cy: number): Chunk {
    const key = chunkKey(cx, cy);
    const cached = this.chunkCache.get(key);
    if (cached) return cached;

    const tiles: WorldTile[] = new Array(CHUNK_SIZE * CHUNK_SIZE);
    const startX = cx * CHUNK_SIZE;
    const startY = cy * CHUNK_SIZE;

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = startX + lx;
        const wy = startY + ly;
        tiles[ly * CHUNK_SIZE + lx] = this.sampleTileAt(wx, wy);
      }
    }

    // Deterministic chunk-level RNG for structures and critters
    const chunkRng = mulberry32(
      (this.seedNum ^ Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) >>> 0
    );

    // ~24% chance per chunk to place a cozy structure on dry land
    if (chunkRng() < 0.24) {
      const lx = 3 + Math.floor(chunkRng() * (CHUNK_SIZE - 6));
      const ly = 3 + Math.floor(chunkRng() * (CHUNK_SIZE - 6));
      const center = tiles[ly * CHUNK_SIZE + lx];
      const struct = pickStructureForBiome(center.biome, chunkRng());
      if (struct && center.biome !== 'ocean') {
        center.prop = null;
        center.structure = struct;
        center.solid = struct !== 'campfire';

        // Clear adjacent tiles around the structure so player can walk up to it
        const neighbors = [
          [lx - 1, ly],
          [lx + 1, ly],
          [lx, ly - 1],
          [lx, ly + 1],
        ];
        for (const [nx, ny] of neighbors) {
          const nt = tiles[ny * CHUNK_SIZE + nx];
          if (nt && nt.biome !== 'ocean') {
            nt.prop = null;
            nt.solid = false;
            if (struct === 'cozy_cabin' && ny === ly + 1) {
              nt.tile = 'stone_path';
            }
          }
        }
      }
    }

    // Spawn 0-2 wandering critters on walkable tiles
    const entities: WorldEntity[] = [];
    const critterCount = chunkRng() < 0.55 ? (chunkRng() < 0.35 ? 2 : 1) : 0;
    for (let i = 0; i < critterCount; i++) {
      const lx = 2 + Math.floor(chunkRng() * (CHUNK_SIZE - 4));
      const ly = 2 + Math.floor(chunkRng() * (CHUNK_SIZE - 4));
      const tile = tiles[ly * CHUNK_SIZE + lx];
      if (!tile.solid && tile.biome !== 'ocean') {
        const kind = pickCritterForBiome(tile.biome, chunkRng());
        if (kind) {
          entities.push({
            id: `${key}:${i}`,
            kind,
            name: CRITTER_CATALOG[kind].name,
            x: tile.x + 0.5,
            y: tile.y + 0.5,
            homeX: tile.x + 0.5,
            homeY: tile.y + 0.5,
            vx: 0,
            vy: 0,
            facing: 'down',
            moveTimer: chunkRng() * 1.5,
            pauseTimer: 0.5 + chunkRng() * 2,
          });
        }
      }
    }

    const chunk: Chunk = { cx, cy, key, tiles, entities };
    this.chunkCache.set(key, chunk);

    // Keep cache bounded for long exploration sessions
    if (this.chunkCache.size > 256) {
      const firstKey = this.chunkCache.keys().next().value;
      if (firstKey) this.chunkCache.delete(firstKey);
    }

    return chunk;
  }

  getTile(wx: number, wy: number): WorldTile {
    const { cx, cy, lx, ly } = worldToChunk(wx, wy);
    const chunk = this.getChunk(cx, cy);
    return chunk.tiles[ly * CHUNK_SIZE + lx];
  }

  /** Find a safe walkable tile near (0, 0) for initial player spawn. */
  findSafeSpawn(): { x: number; y: number } {
    for (let radius = 0; radius < 48; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
          const tile = this.getTile(dx, dy);
          if (!tile.solid && tile.biome !== 'ocean') {
            return { x: dx + 0.5, y: dy + 0.5 };
          }
        }
      }
    }
    return { x: 0.5, y: 0.5 };
  }
}
