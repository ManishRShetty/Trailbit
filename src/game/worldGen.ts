import { BIOME_BOSS_MAP, BOSS_CATALOG } from './bosses';
import { classifyBiome, CRITTER_CATALOG, getCritterStats } from './biomes';
import { fbm2D, hash2D, hashString, mulberry32 } from './noise';
import {
  BiomeId,
  BossId,
  Chunk,
  CritterId,
  KeyId,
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
      // Water is swimmable (not solid)
      return elevation < 0.25
        ? { tile: 'deep_water', solid: false }
        : { tile: 'water', solid: false };
    case 'beach':
      return { tile: 'sand', solid: false };
    case 'meadow':
      return detail > 0.54
        ? { tile: 'lush_grass', solid: false }
        : { tile: 'grass', solid: false };
    case 'forest':
      return detail > 0.56
        ? { tile: 'forest_floor', solid: false }
        : { tile: 'lush_grass', solid: false };
    case 'desert':
      return { tile: 'desert_sand', solid: false };
    case 'snowy_woods':
      return detail > 0.68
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
      if (r1 < 0.18) {
        return r2 > 0.45
          ? { prop: 'oak_tree', solid: true }
          : { prop: 'pine_tree', solid: true };
      }
      if (r1 < 0.23) return { prop: 'berry_bush', solid: true };
      if (r1 < 0.27) return { prop: 'mushroom', solid: false };
      if (r1 < 0.29) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
    case 'desert':
      if (r1 < 0.045) return { prop: 'cactus', solid: true };
      if (r1 < 0.075) return { prop: 'rock', solid: true };
      return { prop: null, solid: false };
    case 'snowy_woods':
      if (r1 < 0.15) return { prop: 'snow_pine', solid: true };
      if (r1 < 0.18) return { prop: 'rock', solid: true };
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

const BIOME_ANIMALS: Record<BiomeId, CritterId[]> = {
  meadow: ['bunny', 'sheep', 'duck', 'snake', 'mongoose', 'eagle'],
  forest: ['fox', 'deer', 'boar', 'tiger', 'snake', 'eagle'],
  beach: ['crab', 'turtle', 'seagull', 'duck'],
  desert: ['desert_lizard', 'camel', 'scorpion', 'snake', 'mongoose', 'eagle'],
  snowy_woods: ['snow_owl', 'arctic_fox', 'wolf', 'penguin'],
  ocean: ['turtle', 'seagull', 'duck'],
};

function pickCritterForBiome(biome: BiomeId, roll: number): CritterId {
  const pool = BIOME_ANIMALS[biome];
  const idx = Math.min(pool.length - 1, Math.floor(roll * pool.length));
  return pool[idx];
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
      scale: 0.0085,
    });
    const moisture = fbm2D(wx + 500, wy - 500, this.seedNum + 37, {
      octaves: 3,
      scale: 0.0065,
    });
    const temperature = fbm2D(wx - 800, wy + 800, this.seedNum + 73, {
      octaves: 3,
      scale: 0.0055,
    });
    // Smooth low-frequency noise so grass, forest floor, and ice form natural patches
    const detail = fbm2D(wx, wy, this.seedNum + 101, {
      octaves: 2,
      scale: 0.08,
    });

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

    const chunkRng = mulberry32(
      (this.seedNum ^ Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) >>> 0
    );

    const entities: WorldEntity[] = [];

    // ~5.5% chance per dry chunk (away from origin spawn) to generate a cozy Village with working Villagers
    const distFromOriginChunks = Math.hypot(cx, cy);
    const centerTile = tiles[8 * CHUNK_SIZE + 8];
    const isVillage =
      distFromOriginChunks >= 2.5 &&
      centerTile.biome !== 'ocean' &&
      chunkRng() < 0.055;
    if (isVillage) {
      // Clear a cozy village plaza with stone paths
      for (let vy = 4; vy <= 12; vy++) {
        for (let vx = 4; vx <= 12; vx++) {
          const vt = tiles[vy * CHUNK_SIZE + vx];
          if (vt && vt.biome !== 'ocean') {
            vt.prop = null;
            vt.solid = false;
            if (vx === 8 || vy === 8) {
              vt.tile = 'stone_path';
            }
          }
        }
      }
      // Central campfire or well
      centerTile.structure =
        centerTile.biome === 'desert' ? 'desert_oasis_well' : 'campfire';
      centerTile.solid = centerTile.structure !== 'campfire';

      // 2-3 Cozy Cabins around the plaza
      const cabinSpots = [
        [5, 5],
        [11, 5],
        [5, 11],
      ];
      for (let i = 0; i < cabinSpots.length; i++) {
        if (i === 2 && chunkRng() < 0.4) continue;
        const [cxSpot, cySpot] = cabinSpots[i];
        const ct = tiles[cySpot * CHUNK_SIZE + cxSpot];
        if (ct && ct.biome !== 'ocean') {
          ct.structure = 'cozy_cabin';
          ct.solid = true;
          const porch = tiles[(cySpot + 1) * CHUNK_SIZE + cxSpot];
          if (porch && porch.biome !== 'ocean') porch.tile = 'stone_path';
        }
      }

      // Spawn 3 friendly Villagers doing their daily jobs
      const villagerJobs = [
        {
          role: 'Farmer',
          line: 'Tending the village soil! Nothing beats fresh meadow air.',
        },
        {
          role: 'Woodcutter',
          line: 'Chopping timber for the village hearths. Watch out for tigers in the woods!',
        },
        {
          role: 'Blacksmith',
          line: 'Hammering tools at the anvil! Keep your knife and pickaxe sharp.',
        },
        {
          role: 'Herbalist',
          line: 'Gathering wild mushrooms and berries for the village.',
        },
        {
          role: 'Shepherd',
          line: 'Rearing our village sheep! Keep those rival tribe hunters away.',
        },
        {
          role: 'Hunter',
          line: 'Watching the borders—the wild tribes have been restless lately.',
        },
        {
          role: 'Baker',
          line: 'Fresh bread is warming by the village campfire!',
        },
      ];
      const vSpots = [
        [7, 7],
        [9, 9],
        [6, 9],
      ];
      for (let i = 0; i < vSpots.length; i++) {
        const [vx, vy] = vSpots[i];
        const vt = tiles[vy * CHUNK_SIZE + vx];
        if (!vt || vt.solid || vt.biome === 'ocean') continue;
        const job =
          villagerJobs[Math.floor(chunkRng() * villagerJobs.length)];
        entities.push({
          id: `${key}:villager:${i}`,
          kind: 'player',
          name: `Villager (${job.role})`,
          x: vt.x + 0.5,
          y: vt.y + 0.5,
          homeX: vt.x + 0.5,
          homeY: vt.y + 0.5,
          vx: 0,
          vy: 0,
          facing: 'down',
          state: 'idle',
          stateTimer: 0.5 + chunkRng() * 1.5,
          alive: true,
          respawnTimer: 0,
          hp: 100,
          maxHp: 100,
          friendship: 0,
          tamed: false,
          attackCooldown: 0,
          isVillager: true,
          faction: 'village',
          villagerRole: job.role,
          villagerLine: job.line,
        });
      }

      // Spawn 2 village sheep reared near the plaza
      const sheepStats = getCritterStats('sheep');
      for (const [sxSpot, sySpot] of [
        [10, 7],
        [10, 10],
      ]) {
        const st = tiles[sySpot * CHUNK_SIZE + sxSpot];
        if (st && !st.solid && st.biome !== 'ocean') {
          entities.push({
            id: `${key}:village_sheep:${sxSpot}`,
            kind: 'sheep',
            name: 'Village Sheep',
            x: st.x + 0.5,
            y: st.y + 0.5,
            homeX: st.x + 0.5,
            homeY: st.y + 0.5,
            vx: 0,
            vy: 0,
            facing: 'down',
            state: 'idle',
            stateTimer: 0.8 + chunkRng() * 1.5,
            alive: true,
            respawnTimer: 0,
            hp: sheepStats.maxHp,
            maxHp: sheepStats.maxHp,
            friendship: 0,
            tamed: false,
            attackCooldown: 0,
            faction: 'village',
          });
        }
      }
    }

    // ~4.5% chance per non-origin dry chunk to spawn a Territorial Tribe Camp
    const isTribeCamp =
      !isVillage &&
      distFromOriginChunks >= 1.2 &&
      centerTile.biome !== 'ocean' &&
      chunkRng() < 0.045;

    if (isTribeCamp) {
      for (let ty = 6; ty <= 10; ty++) {
        for (let tx = 6; tx <= 10; tx++) {
          const tt = tiles[ty * CHUNK_SIZE + tx];
          if (tt && tt.biome !== 'ocean') {
            tt.prop = null;
            tt.solid = false;
          }
        }
      }
      centerTile.structure = 'campfire';
      centerTile.solid = false;

      const isGuardianTribe = chunkRng() < 0.4;
      let tribeName = 'Wild Tribe';
      let guardianKind: CritterId | 'dune_lion' | null = null;
      if (centerTile.biome === 'desert') {
        tribeName = isGuardianTribe ? 'Lion Tribe' : 'Dune Tribe';
        guardianKind = isGuardianTribe ? 'dune_lion' : null;
      } else if (centerTile.biome === 'forest') {
        tribeName = isGuardianTribe ? 'Tiger Tribe' : 'Forest Tribe';
        guardianKind = isGuardianTribe ? 'tiger' : null;
      } else if (centerTile.biome === 'snowy_woods') {
        tribeName = isGuardianTribe ? 'Wolf Tribe' : 'Frost Tribe';
        guardianKind = isGuardianTribe ? 'wolf' : null;
      } else if (centerTile.biome === 'meadow') {
        tribeName = isGuardianTribe ? 'Eagle Tribe' : 'Plains Tribe';
        guardianKind = isGuardianTribe ? 'eagle' : null;
      } else {
        tribeName = 'Coast Tribe';
      }

      // 2-3 Tribe Warriors
      for (const [wxSpot, wySpot] of [
        [7, 7],
        [9, 8],
        [8, 10],
      ]) {
        const wt = tiles[wySpot * CHUNK_SIZE + wxSpot];
        if (!wt || wt.solid || wt.biome === 'ocean') continue;
        entities.push({
          id: `${key}:tribe:${wxSpot}:${wySpot}`,
          kind: 'player',
          name: `${tribeName} Warrior`,
          x: wt.x + 0.5,
          y: wt.y + 0.5,
          homeX: wt.x + 0.5,
          homeY: wt.y + 0.5,
          vx: 0,
          vy: 0,
          facing: 'down',
          state: 'idle',
          stateTimer: 0.6 + chunkRng() * 1.2,
          alive: true,
          respawnTimer: 0,
          hp: 75,
          maxHp: 75,
          friendship: 0,
          tamed: false,
          attackCooldown: 0,
          isTribe: true,
          faction: 'tribe',
          villagerRole: tribeName,
          villagerLine: `Leave ${tribeName} territory immediately, outsider!`,
        });
      }

      // Rare Guardian Tribe brings a tamed guardian beast!
      if (guardianKind) {
        const gt = tiles[7 * CHUNK_SIZE + 9];
        if (gt && !gt.solid) {
          const gHp =
            guardianKind === 'dune_lion'
              ? 120
              : getCritterStats(guardianKind).maxHp;
          entities.push({
            id: `${key}:tribe_guardian`,
            kind: guardianKind,
            name: `${tribeName} Guardian`,
            x: gt.x + 0.5,
            y: gt.y + 0.5,
            homeX: gt.x + 0.5,
            homeY: gt.y + 0.5,
            vx: 0,
            vy: 0,
            facing: 'down',
            state: 'idle',
            stateTimer: 0.8,
            alive: true,
            respawnTimer: 0,
            hp: gHp,
            maxHp: gHp,
            friendship: 0,
            tamed: false,
            attackCooldown: 0,
            faction: 'tribe',
            villagerRole: `${tribeName} Beast`,
          });
        }
      }
    }

    // ~24% chance per chunk to place a standalone cozy structure on dry land
    if (!isVillage && !isTribeCamp && chunkRng() < 0.24) {
      const lx = 3 + Math.floor(chunkRng() * (CHUNK_SIZE - 6));
      const ly = 3 + Math.floor(chunkRng() * (CHUNK_SIZE - 6));
      const center = tiles[ly * CHUNK_SIZE + lx];
      const struct = pickStructureForBiome(center.biome, chunkRng());
      if (struct && center.biome !== 'ocean') {
        center.prop = null;
        center.structure = struct;
        center.solid = struct !== 'campfire';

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

    // ~6% chance per non-origin chunk to spawn a Biome Boss Lair
    if (!isVillage && !isTribeCamp && distFromOriginChunks >= 1.5 && chunkRng() < 0.06) {
      const lx = Math.floor(CHUNK_SIZE / 2);
      const ly = Math.floor(CHUNK_SIZE / 2);
      const center = tiles[ly * CHUNK_SIZE + lx];
      const bossId = BIOME_BOSS_MAP[center.biome];
      if (bossId && !center.solid) {
        const bDef = BOSS_CATALOG[bossId];
        center.prop = null;
        center.structure = null;
        entities.push({
          id: `${key}:boss:${bossId}`,
          kind: bossId,
          name: bDef.name,
          x: center.x + 0.5,
          y: center.y + 0.5,
          homeX: center.x + 0.5,
          homeY: center.y + 0.5,
          vx: 0,
          vy: 0,
          facing: 'down',
          state: 'idle',
          stateTimer: 1.0,
          alive: true,
          respawnTimer: 0,
          hp: bDef.maxHp,
          maxHp: bDef.maxHp,
          friendship: 0,
          tamed: false,
          attackCooldown: 0,
          isBoss: true,
          bossId,
        });

        // Elder Tiger lair comes with a tiger guard
        if (bossId === 'elder_tiger') {
          const gTile = tiles[(ly + 1) * CHUNK_SIZE + (lx + 1)];
          if (gTile && !gTile.solid) {
            const tDef = CRITTER_CATALOG.tiger;
            const tStats = getCritterStats('tiger');
            entities.push({
              id: `${key}:guard:tiger`,
              kind: 'tiger',
              name: tDef.name,
              x: gTile.x + 0.5,
              y: gTile.y + 0.5,
              homeX: gTile.x + 0.5,
              homeY: gTile.y + 0.5,
              vx: 0,
              vy: 0,
              facing: 'down',
              state: 'idle',
              stateTimer: 0.8,
              alive: true,
              respawnTimer: 0,
              hp: tStats.maxHp,
              maxHp: tStats.maxHp,
              friendship: 0,
              tamed: false,
              attackCooldown: 0,
            });
          }
        }
      }
    }

    // Rare Easter Egg: Clever Chimpanzee (~3% chance in forest or meadow)
    if (chunkRng() < 0.03) {
      const lx = 4 + Math.floor(chunkRng() * (CHUNK_SIZE - 8));
      const ly = 4 + Math.floor(chunkRng() * (CHUNK_SIZE - 8));
      const tile = tiles[ly * CHUNK_SIZE + lx];
      if (!tile.solid && (tile.biome === 'forest' || tile.biome === 'meadow')) {
        const cDef = CRITTER_CATALOG.chimpanzee;
        const cStats = getCritterStats('chimpanzee');
        entities.push({
          id: `${key}:easter:chimp`,
          kind: 'chimpanzee',
          name: cDef.name,
          x: tile.x + 0.5,
          y: tile.y + 0.5,
          homeX: tile.x + 0.5,
          homeY: tile.y + 0.5,
          vx: 0,
          vy: 0,
          facing: 'down',
          state: 'idle',
          stateTimer: 1.0,
          alive: true,
          respawnTimer: 0,
          hp: cStats.maxHp,
          maxHp: cStats.maxHp,
          friendship: 0,
          tamed: false,
          attackCooldown: 0,
        });
      }
    }

    // Spawn 1-3 animals per chunk so ecosystems & predator/prey interactions happen naturally
    const animalCount = 1 + Math.floor(chunkRng() * 3);
    for (let i = 0; i < animalCount; i++) {
      const lx = 2 + Math.floor(chunkRng() * (CHUNK_SIZE - 4));
      const ly = 2 + Math.floor(chunkRng() * (CHUNK_SIZE - 4));
      const tile = tiles[ly * CHUNK_SIZE + lx];
      if (!tile.solid) {
        const kind = pickCritterForBiome(tile.biome, chunkRng());
        const def = CRITTER_CATALOG[kind];
        const stats = getCritterStats(kind);
        if (tile.biome === 'ocean' && !def.canSwim && !def.canFly) {
          continue;
        }
        entities.push({
          id: `${key}:${i}`,
          kind,
          name: def.name,
          x: tile.x + 0.5,
          y: tile.y + 0.5,
          homeX: tile.x + 0.5,
          homeY: tile.y + 0.5,
          vx: 0,
          vy: 0,
          facing: 'down',
          state: 'idle',
          stateTimer: 0.4 + chunkRng() * 1.5,
          alive: true,
          respawnTimer: 0,
          hp: stats.maxHp,
          maxHp: stats.maxHp,
          friendship: 0,
          tamed: false,
          attackCooldown: 0,
        });
      }
    }

    const chunk: Chunk = { cx, cy, key, tiles, entities };
    this.chunkCache.set(key, chunk);

    if (this.chunkCache.size > 512) {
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

  /** Find a safe dry walkable tile near (0, 0) for initial player spawn, away from villages and tribe camps. */
  findSafeSpawn(): { x: number; y: number } {
    let fallback: { x: number; y: number } | null = null;
    for (let radius = 0; radius < 48; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
          const tile = this.getTile(dx, dy);
          if (!tile.solid && tile.biome !== 'ocean') {
            if (!fallback) fallback = { x: dx + 0.5, y: dy + 0.5 };
            const { cx, cy } = worldToChunk(dx, dy);
            const chunk = this.getChunk(cx, cy);
            const nearSettlement = chunk.entities.some(
              (e) => e.isVillager || e.isTribe
            );
            if (!nearSettlement) {
              return { x: dx + 0.5, y: dy + 0.5 };
            }
          }
        }
      }
    }
    return fallback ?? { x: 0.5, y: 0.5 };
  }

  /**
   * Scans surrounding chunks for the nearest unclaimed Biome Boss Guardian.
   */
  findNearestUnclaimedBoss(
    fromX: number,
    fromY: number,
    collectedKeys: KeyId[],
    maxChunkRadius = 10
  ): { bossId: BossId; name: string; x: number; y: number; dist: number } | null {
    const startCx = Math.floor(fromX / CHUNK_SIZE);
    const startCy = Math.floor(fromY / CHUNK_SIZE);
    let best: {
      bossId: BossId;
      name: string;
      x: number;
      y: number;
      dist: number;
    } | null = null;

    for (let r = 0; r <= maxChunkRadius; r++) {
      for (let cy = startCy - r; cy <= startCy + r; cy++) {
        for (let cx = startCx - r; cx <= startCx + r; cx++) {
          if (Math.abs(cx - startCx) !== r && Math.abs(cy - startCy) !== r) {
            continue;
          }
          const ch = this.getChunk(cx, cy);
          for (const ent of ch.entities) {
            if (!ent.alive || !ent.isBoss || !ent.bossId) continue;
            const bDef = BOSS_CATALOG[ent.bossId];
            if (bDef.keyId && collectedKeys.includes(bDef.keyId)) continue;
            const dist = Math.hypot(ent.x - fromX, ent.y - fromY);
            if (!best || dist < best.dist) {
              best = {
                bossId: ent.bossId,
                name: bDef.name,
                x: ent.x,
                y: ent.y,
                dist,
              };
            }
          }
        }
      }
      if (best) return best;
    }
    return best;
  }
}
