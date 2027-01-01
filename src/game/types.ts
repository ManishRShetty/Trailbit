export type BiomeId =
  | 'ocean'
  | 'beach'
  | 'meadow'
  | 'forest'
  | 'desert'
  | 'snowy_woods';

export type TileId =
  | 'deep_water'
  | 'water'
  | 'sand'
  | 'grass'
  | 'lush_grass'
  | 'forest_floor'
  | 'desert_sand'
  | 'snow'
  | 'ice'
  | 'stone_path'
  | 'wood_floor';

export type PropId =
  | 'oak_tree'
  | 'pine_tree'
  | 'snow_pine'
  | 'flower_patch'
  | 'berry_bush'
  | 'mushroom'
  | 'cactus'
  | 'rock'
  | 'driftwood';

export type StructureId =
  | 'cozy_cabin'
  | 'campfire'
  | 'ancient_ruins'
  | 'forest_shrine'
  | 'desert_oasis_well'
  | 'log_wall'
  | 'wood_fence'
  | 'torch';

export type CritterId =
  | 'bunny'
  | 'sheep'
  | 'duck'
  | 'snake'
  | 'mongoose'
  | 'eagle'
  | 'fox'
  | 'deer'
  | 'tiger'
  | 'boar'
  | 'crab'
  | 'turtle'
  | 'seagull'
  | 'desert_lizard'
  | 'camel'
  | 'scorpion'
  | 'snow_owl'
  | 'arctic_fox'
  | 'wolf'
  | 'penguin'
  | 'chimpanzee';

export type BossId =
  | 'abyssal_shark'
  | 'giant_crocodile'
  | 'elder_tiger'
  | 'dune_lion'
  | 'frost_alpha_wolf'
  | 'sky_sovereign_eagle'
  | 'apex_hunter';

export type KeyId =
  | 'tide_key'
  | 'shore_key'
  | 'fang_key'
  | 'sun_key'
  | 'frost_key'
  | 'wind_key';

export type GameMode = 'explorer' | 'survival';

export type DifficultyMode = 'easy' | 'normal' | 'hard' | 'hardcore';

export type ToolId = 'knife' | 'axe' | 'pickaxe';

export type AnimalBehaviorState =
  | 'idle'
  | 'wander'
  | 'ambush'
  | 'chase'
  | 'flee'
  | 'rest'
  | 'attack_player'
  | 'follow_player';

export type DiscoveryCategory = 'biome' | 'structure' | 'critter';

export interface WorldTile {
  x: number;
  y: number;
  biome: BiomeId;
  tile: TileId;
  prop: PropId | null;
  structure: StructureId | null;
  solid: boolean;
}

export interface WorldEntity {
  id: string;
  kind: CritterId | BossId | 'player';
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  facing: 'up' | 'down' | 'left' | 'right';
  state: AnimalBehaviorState;
  stateTimer: number;
  targetEntityId?: string;
  alive: boolean;
  respawnTimer: number;
  hp: number;
  maxHp: number;
  friendship: number; // 0..100
  tamed: boolean;
  attackCooldown: number;
  isBoss?: boolean;
  bossId?: BossId;
  isVillager?: boolean;
  isTribe?: boolean;
  isCompanion?: boolean;
  faction?: 'village' | 'tribe';
  villagerRole?: string;
  villagerLine?: string;
  specialCooldown?: number;
  specialTelegraph?: number;
}

export interface Chunk {
  cx: number;
  cy: number;
  key: string;
  tiles: WorldTile[]; // length = CHUNK_SIZE * CHUNK_SIZE
  entities: WorldEntity[];
}

export interface DiscoveryEntry {
  id: string;
  category: DiscoveryCategory;
  name: string;
  description: string;
  discoveredAt: number;
}

export interface TamedCompanionSave {
  id: string;
  kind: CritterId;
  name: string;
  x: number;
  y: number;
}

export interface DlcPack {
  id: string;
  name: string;
  description: string;
  sizeBytes: number;
  installed: boolean;
}

export interface GameSettings {
  cameraTilePx: 48 | 64 | 80;
  showLabels: boolean;
  showCoordinates?: boolean;
  soundEnabled: boolean;
  defaultMode: GameMode;
  wsUrlOverride: string;
}

export interface SaveState {
  id: string;
  worldName: string;
  seed: string; // numeric seed string e.g. "4829103"
  mode: GameMode;
  difficulty?: DifficultyMode;
  playerX: number;
  playerY: number;
  playerHp: number;
  meatCount: number;
  woodCount?: number;
  stoneCount?: number;
  unlockedTools: ToolId[];
  hasChoppedTree: boolean;
  hasHuntedSheep: boolean;
  hasBed: boolean;
  respawnPoint: { x: number; y: number } | null;
  tamedCompanions: TamedCompanionSave[];
  reserveCompanions: TamedCompanionSave[];
  collectedKeys: KeyId[];
  hunterDefeated: boolean;
  tribeAmbushTriggered?: boolean;
  discoveries: Record<string, DiscoveryEntry>;
  lastPlayedAt: number;
}
