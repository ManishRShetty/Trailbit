import { BiomeId, CritterId, StructureId } from './types';

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  description: string;
  badgeColor: string;
}

export const BIOME_CATALOG: Record<BiomeId, BiomeDefinition> = {
  ocean: {
    id: 'ocean',
    name: 'Open Ocean',
    description: 'Calm azure waters where you can swim between distant shores.',
    badgeColor: '#2563eb',
  },
  beach: {
    id: 'beach',
    name: 'Sunlit Beach',
    description: 'Warm sandy shores dotted with driftwood, turtles, and crabs.',
    badgeColor: '#eab308',
  },
  meadow: {
    id: 'meadow',
    name: 'Cozy Meadow',
    description: 'Soft rolling grasslands filled with wildflowers and gentle wildlife.',
    badgeColor: '#22c55e',
  },
  forest: {
    id: 'forest',
    name: 'Whispering Forest',
    description: 'Tall shaded woodland of oaks, deer, foxes, and prowling tigers.',
    badgeColor: '#15803d',
  },
  desert: {
    id: 'desert',
    name: 'Golden Dunes',
    description: 'Sun-baked sands with hardy cacti, camels, and desert hunters.',
    badgeColor: '#f59e0b',
  },
  snowy_woods: {
    id: 'snowy_woods',
    name: 'Snowy Woods',
    description: 'Crisp frost-dusted pines, arctic foxes, wolves, and penguins.',
    badgeColor: '#38bdf8',
  },
};

export const STRUCTURE_CATALOG: Record<
  StructureId,
  { name: string; description: string; interactionText: string }
> = {
  cozy_cabin: {
    name: 'Cozy Cabin',
    description: 'A warm timber cottage tucked into the landscape.',
    interactionText:
      'You peek inside the cozy cabin. A kettle hums softly on the stove.',
  },
  campfire: {
    name: 'Traveler Campfire',
    description: 'Crackling embers left by a fellow wanderer.',
    interactionText:
      'You warm your hands by the crackling campfire. Everything feels peaceful.',
  },
  ancient_ruins: {
    name: 'Ancient Ruins',
    description: 'Mossy stone pillars from a forgotten era.',
    interactionText:
      'You trace the weathered carvings on the stone. They hum with quiet history.',
  },
  forest_shrine: {
    name: 'Forest Shrine',
    description: 'A small wooden shrine wrapped in ribbons and moss.',
    interactionText:
      'You leave a wildflower at the shrine. A gentle breeze rustles the leaves.',
  },
  desert_oasis_well: {
    name: 'Oasis Well',
    description: 'A cool stone well fed by an underground spring.',
    interactionText:
      'You draw a sip of cool, clear water from the desert well. Refreshing!',
  },
  log_wall: {
    name: 'Log Wall',
    description: 'Sturdy stacked timber walls for your rescue base.',
    interactionText: 'Solid oak logs stacked tightly together.',
  },
  wood_fence: {
    name: 'Wooden Fence',
    description: 'A cozy wooden enclosure fence to keep rescued animals safe.',
    interactionText: 'Sturdy wooden rails keeping the enclosure secure.',
  },
  torch: {
    name: 'Camp Torch',
    description: 'A warm flickering torch that lights up the night.',
    interactionText: 'The torch crackles brightly, pushing back the dark.',
  },
};

export interface CritterDefinition {
  name: string;
  description: string;
  greeting: string;
  /** Prey species this animal actively hunts */
  hunts: CritterId[];
  /** True if this predator crouches/waits in ambush before dashing */
  ambushPredator?: boolean;
  /** Base wander speed (tiles/sec) */
  speed: number;
  /** Chase speed when hunting (tiles/sec) */
  chaseSpeed: number;
  /** Can this animal enter water tiles? */
  canSwim?: boolean;
  /** Flies over water and obstacles */
  canFly?: boolean;
}

export const CRITTER_CATALOG: Record<CritterId, CritterDefinition> = {
  bunny: {
    name: 'Meadow Bunny',
    description: 'A fluffy rabbit that hops between wildflower patches.',
    greeting: 'The little bunny twitches its nose and hops happily!',
    hunts: [],
    speed: 1.5,
    chaseSpeed: 2.6,
  },
  sheep: {
    name: 'Fluffy Sheep',
    description: 'A calm woolly sheep grazing in the open meadow.',
    greeting: 'The sheep lets out a soft "baa" and nibbles on clover.',
    hunts: [],
    speed: 1.0,
    chaseSpeed: 2.0,
  },
  duck: {
    name: 'Pond Duck',
    description: 'A cheerful duck that waddles on grass and swims in water.',
    greeting: 'Quack! The duck flaps its wings cheerfully.',
    hunts: [],
    speed: 1.2,
    chaseSpeed: 2.0,
    canSwim: true,
  },
  snake: {
    name: 'Grass Snake',
    description: 'A slender green-and-gold snake slithering through tall grass.',
    greeting: 'The snake flicks its tongue curiously and glides past.',
    hunts: ['bunny'],
    speed: 1.6,
    chaseSpeed: 2.5,
  },
  mongoose: {
    name: 'Swift Mongoose',
    description: 'A fearless little hunter famous for tracking down snakes.',
    greeting: 'The mongoose stands tall on its hind legs, scanning the grass.',
    hunts: ['snake', 'scorpion'],
    speed: 2.0,
    chaseSpeed: 3.4,
  },
  eagle: {
    name: 'Golden Eagle',
    description: 'A sharp-eyed raptor soaring overhead in search of snakes and rabbits.',
    greeting: 'The eagle lets out a crisp cry from above!',
    hunts: ['snake', 'bunny', 'desert_lizard'],
    speed: 2.4,
    chaseSpeed: 4.0,
    canFly: true,
  },
  fox: {
    name: 'Woodland Fox',
    description: 'A curious amber fox patrolling the forest edge.',
    greeting: 'The fox tilts its head and lets out a soft, friendly yip.',
    hunts: ['bunny', 'duck'],
    speed: 1.8,
    chaseSpeed: 3.1,
  },
  deer: {
    name: 'Gentle Deer',
    description: 'A calm forest deer grazing near mossy clearings.',
    greeting: 'The deer blinks slowly and lets you admire its antlers.',
    hunts: [],
    speed: 1.5,
    chaseSpeed: 3.2,
  },
  tiger: {
    name: 'Bengal Tiger',
    description: 'A striped apex predator that patiently ambushes deer and boars.',
    greeting: 'The tiger watches you with calm, amber eyes before prowling on.',
    hunts: ['deer', 'boar', 'sheep'],
    ambushPredator: true,
    speed: 1.5,
    chaseSpeed: 4.2,
  },
  boar: {
    name: 'Forest Boar',
    description: 'A sturdy wild boar rooting around oak trees for mushrooms.',
    greeting: 'The boar snorts softly and trots back to its foraging.',
    hunts: [],
    speed: 1.4,
    chaseSpeed: 2.8,
  },
  crab: {
    name: 'Shore Crab',
    description: 'A tiny red crab scuttling along the warm sand.',
    greeting: 'The crab clicks its claws rhythmically like a tiny applause.',
    hunts: [],
    speed: 1.3,
    chaseSpeed: 2.1,
    canSwim: true,
  },
  turtle: {
    name: 'Sea Turtle',
    description: 'A gentle shelled turtle resting on beaches and swimming offshore.',
    greeting: 'The turtle slowly pokes its head out and blinks peacefully.',
    hunts: [],
    speed: 0.7,
    chaseSpeed: 1.2,
    canSwim: true,
  },
  seagull: {
    name: 'Coastal Seagull',
    description: 'A breezy white gull gliding over beaches and waves.',
    greeting: 'The seagull squawks happily, hoping for a snack.',
    hunts: ['crab'],
    speed: 2.2,
    chaseSpeed: 3.5,
    canFly: true,
  },
  desert_lizard: {
    name: 'Sand Gecko',
    description: 'A sun-loving lizard basking on warm desert stones.',
    greeting: 'The sand gecko does a few tiny push-ups on a warm rock!',
    hunts: [],
    speed: 1.6,
    chaseSpeed: 2.7,
  },
  camel: {
    name: 'Desert Camel',
    description: 'A steady, relaxed camel wandering across golden dunes.',
    greeting: 'The camel chews calmly and nods its head.',
    hunts: [],
    speed: 1.1,
    chaseSpeed: 1.9,
  },
  scorpion: {
    name: 'Dune Scorpion',
    description: 'A small desert scorpion hiding near sandstone rocks.',
    greeting: 'The scorpion raises its pincers defensively, then scuttles away.',
    hunts: ['desert_lizard'],
    speed: 1.4,
    chaseSpeed: 2.3,
  },
  snow_owl: {
    name: 'Frost Owl',
    description: 'A snowy white owl watching over the frozen clearings.',
    greeting: 'The snow owl hoots softly, puffing its feathers against the chill.',
    hunts: ['bunny', 'arctic_fox'],
    speed: 2.0,
    chaseSpeed: 3.4,
    canFly: true,
  },
  arctic_fox: {
    name: 'Arctic Fox',
    description: 'A snow-white fox darting between frosted pines.',
    greeting: 'The arctic fox curls its fluffy tail around its paws.',
    hunts: ['penguin'],
    speed: 1.8,
    chaseSpeed: 3.0,
  },
  wolf: {
    name: 'Timber Wolf',
    description: 'A sleek grey wolf that stalks prey through snowy woods.',
    greeting: 'The wolf lets out a low, distant howl into the crisp air.',
    hunts: ['deer', 'sheep', 'arctic_fox'],
    ambushPredator: true,
    speed: 1.7,
    chaseSpeed: 3.8,
  },
  penguin: {
    name: 'Snow Penguin',
    description: 'A cheerful waddling penguin that loves icy shores and water.',
    greeting: 'The penguin waddles up and gives a polite little bow!',
    hunts: [],
    speed: 1.1,
    chaseSpeed: 2.0,
    canSwim: true,
  },
  chimpanzee: {
    name: 'Clever Chimpanzee',
    description:
      'A rare, real-life inspired Easter Egg chimp! Curious, expressive, and full of tricks.',
    greeting:
      'Easter Egg! The chimpanzee hoots, claps its hands, and mimics your pose!',
    hunts: [],
    speed: 1.6,
    chaseSpeed: 2.8,
  },
};

export interface CritterCombatStats {
  maxHp: number;
  hostileInSurvival: boolean;
  attackDamage: number;
  tameable: boolean;
  meatDrop: number;
}

const DEFAULT_PREY_STATS: CritterCombatStats = {
  maxHp: 35,
  hostileInSurvival: false,
  attackDamage: 0,
  tameable: false,
  meatDrop: 1,
};

const CRITTER_STATS_OVERRIDES: Partial<Record<CritterId, Partial<CritterCombatStats>>> = {
  deer: { maxHp: 45, meatDrop: 2 },
  sheep: { maxHp: 40, meatDrop: 2 },
  camel: { maxHp: 70, meatDrop: 2 },
  boar: { maxHp: 55, hostileInSurvival: true, attackDamage: 10, meatDrop: 2 },
  snake: { maxHp: 30, hostileInSurvival: true, attackDamage: 8, meatDrop: 1 },
  scorpion: { maxHp: 25, hostileInSurvival: true, attackDamage: 7, meatDrop: 0 },
  fox: { maxHp: 45, hostileInSurvival: false, attackDamage: 8, tameable: true, meatDrop: 1 },
  arctic_fox: { maxHp: 45, hostileInSurvival: false, attackDamage: 8, tameable: true, meatDrop: 1 },
  mongoose: { maxHp: 40, hostileInSurvival: false, attackDamage: 10, tameable: true, meatDrop: 1 },
  eagle: { maxHp: 45, hostileInSurvival: true, attackDamage: 10, tameable: true, meatDrop: 1 },
  snow_owl: { maxHp: 45, hostileInSurvival: false, attackDamage: 9, tameable: true, meatDrop: 1 },
  wolf: { maxHp: 75, hostileInSurvival: true, attackDamage: 14, tameable: true, meatDrop: 2 },
  tiger: { maxHp: 100, hostileInSurvival: true, attackDamage: 18, tameable: true, meatDrop: 3 },
  chimpanzee: { maxHp: 60, hostileInSurvival: false, attackDamage: 0, tameable: false, meatDrop: 0 },
};

export function getCritterStats(id: CritterId): CritterCombatStats {
  const override = CRITTER_STATS_OVERRIDES[id];
  return override ? { ...DEFAULT_PREY_STATS, ...override } : DEFAULT_PREY_STATS;
}

export function classifyBiome(
  elevation: number,
  moisture: number,
  temperature: number
): BiomeId {
  if (elevation < 0.34) {
    return 'ocean';
  }
  if (elevation < 0.40) {
    return 'beach';
  }
  if (temperature < 0.34) {
    return 'snowy_woods';
  }
  if (temperature > 0.66 && moisture < 0.48) {
    return 'desert';
  }
  if (moisture > 0.54) {
    return 'forest';
  }
  return 'meadow';
}
