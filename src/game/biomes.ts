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
    description: 'Calm azure waters stretching beyond the horizon.',
    badgeColor: '#2563eb',
  },
  beach: {
    id: 'beach',
    name: 'Sunlit Beach',
    description: 'Warm sandy shores dotted with driftwood and scuttling crabs.',
    badgeColor: '#eab308',
  },
  meadow: {
    id: 'meadow',
    name: 'Cozy Meadow',
    description: 'Soft rolling grasslands filled with wildflowers and gentle breezes.',
    badgeColor: '#22c55e',
  },
  forest: {
    id: 'forest',
    name: 'Whispering Forest',
    description: 'Shaded woodland of oaks, berries, and hidden shrines.',
    badgeColor: '#15803d',
  },
  desert: {
    id: 'desert',
    name: 'Golden Dunes',
    description: 'Sun-baked sands with hardy cacti and quiet oasis wells.',
    badgeColor: '#f59e0b',
  },
  snowy_woods: {
    id: 'snowy_woods',
    name: 'Snowy Woods',
    description: 'Crisp frost-dusted pines and peaceful frozen clearings.',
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
};

export const CRITTER_CATALOG: Record<
  CritterId,
  { name: string; description: string; greeting: string }
> = {
  bunny: {
    name: 'Meadow Bunny',
    description: 'A fluffy rabbit that hops between wildflower patches.',
    greeting: 'The little bunny twitches its nose and hops happily!',
  },
  fox: {
    name: 'Woodland Fox',
    description: 'A curious amber fox patrolling the forest edge.',
    greeting: 'The fox tilts its head and lets out a soft, friendly yip.',
  },
  deer: {
    name: 'Gentle Deer',
    description: 'A calm forest deer grazing near mossy clearings.',
    greeting: 'The deer blinks slowly and lets you admire its antlers.',
  },
  crab: {
    name: 'Shore Crab',
    description: 'A tiny red crab scuttling along the warm sand.',
    greeting: 'The crab clicks its claws rhythmically like a tiny applause.',
  },
  snow_owl: {
    name: 'Frost Owl',
    description: 'A snowy white owl watching over the frozen pines.',
    greeting: 'The snow owl hoots softly, puffing its feathers against the chill.',
  },
  desert_lizard: {
    name: 'Sand Gecko',
    description: 'A sun-loving lizard basking on warm desert stones.',
    greeting: 'The sand gecko does a few tiny push-ups on a warm rock!',
  },
};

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
