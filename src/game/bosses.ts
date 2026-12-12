import { BiomeId, BossId, KeyId } from './types';

export interface BossDefinition {
  id: BossId;
  name: string;
  biome: BiomeId | 'any';
  keyId: KeyId | null;
  keyName: string | null;
  maxHp: number;
  attackDamage: number;
  speed: number;
  chaseSpeed: number;
  canSwim?: boolean;
  canFly?: boolean;
  description: string;
  taunt: string;
}

export const BOSS_CATALOG: Record<BossId, BossDefinition> = {
  abyssal_shark: {
    id: 'abyssal_shark',
    name: 'Abyssal Shark',
    biome: 'ocean',
    keyId: 'tide_key',
    keyName: 'Tide Key',
    maxHp: 240,
    attackDamage: 22,
    speed: 1.8,
    chaseSpeed: 3.6,
    canSwim: true,
    description: 'A scarred great white shark ruling the deep open ocean.',
    taunt: 'A massive dorsal fin slices through the waves — Abyssal Shark!',
  },
  giant_crocodile: {
    id: 'giant_crocodile',
    name: 'Giant Crocodile',
    biome: 'beach',
    keyId: 'shore_key',
    keyName: 'Shore Key',
    maxHp: 250,
    attackDamage: 24,
    speed: 1.4,
    chaseSpeed: 3.3,
    canSwim: true,
    description: 'An armored ancient crocodile guarding the sunlit shores.',
    taunt: 'The sand trembles as the Giant Crocodile snaps its jaws!',
  },
  elder_tiger: {
    id: 'elder_tiger',
    name: 'Elder Bengal Tiger',
    biome: 'forest',
    keyId: 'fang_key',
    keyName: 'Fang Key',
    maxHp: 280,
    attackDamage: 26,
    speed: 1.7,
    chaseSpeed: 4.3,
    description: 'A battle-worn giant tiger commanding the deepest forest dens.',
    taunt: 'A thunderous roar shakes the canopy — Elder Bengal Tiger!',
  },
  dune_lion: {
    id: 'dune_lion',
    name: 'Dune Lion',
    biome: 'desert',
    keyId: 'sun_key',
    keyName: 'Sun Key',
    maxHp: 270,
    attackDamage: 25,
    speed: 1.7,
    chaseSpeed: 4.1,
    description: 'A golden-maned apex lion reigning over the scorching dunes.',
    taunt: 'The Dune Lion steps onto the ridge with a fierce roar!',
  },
  frost_alpha_wolf: {
    id: 'frost_alpha_wolf',
    name: 'Frost Alpha Wolf',
    biome: 'snowy_woods',
    keyId: 'frost_key',
    keyName: 'Frost Key',
    maxHp: 260,
    attackDamage: 24,
    speed: 1.9,
    chaseSpeed: 4.2,
    description: 'A towering silver-furred alpha wolf leading the frozen pack.',
    taunt: 'An icy howl echoes through the pines — Frost Alpha Wolf!',
  },
  sky_sovereign_eagle: {
    id: 'sky_sovereign_eagle',
    name: 'Sky Sovereign Eagle',
    biome: 'meadow',
    keyId: 'wind_key',
    keyName: 'Wind Key',
    maxHp: 230,
    attackDamage: 22,
    speed: 2.3,
    chaseSpeed: 4.4,
    canFly: true,
    description: 'A colossal golden raptor watching over the rolling meadows.',
    taunt: 'A huge shadow sweeps the grass — Sky Sovereign Eagle!',
  },
  apex_hunter: {
    id: 'apex_hunter',
    name: 'Apex Human Hunter',
    biome: 'any',
    keyId: null,
    keyName: null,
    maxHp: 420,
    attackDamage: 30,
    speed: 2.2,
    chaseSpeed: 4.0,
    description:
      'A ruthless poacher who tracked the 6 Keys to claim the wilds for himself.',
    taunt:
      'The Apex Human Hunter steps out of the shadows: "Hand over those 6 Keys!"',
  },
};

export const BIOME_BOSS_MAP: Partial<Record<BiomeId, BossId>> = {
  ocean: 'abyssal_shark',
  beach: 'giant_crocodile',
  forest: 'elder_tiger',
  desert: 'dune_lion',
  snowy_woods: 'frost_alpha_wolf',
  meadow: 'sky_sovereign_eagle',
};

export const ALL_KEY_IDS: KeyId[] = [
  'tide_key',
  'shore_key',
  'fang_key',
  'sun_key',
  'frost_key',
  'wind_key',
];
