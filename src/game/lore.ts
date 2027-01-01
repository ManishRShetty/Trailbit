import { StructureId } from './types';

export const LORE_FRAGMENTS: Record<StructureId, string[]> = {
  cozy_cabin: [
    'Journal Note: "A stranger in a dark coat asked about the 6 Biome Keys today. Keep your tamed companions close."',
    'Journal Note: "The Elder Tiger only respects those who stand beside a loyal pack."',
    'Journal Note: "I saw a rare Chimpanzee near the forest edge—it tried to copy my wave!"',
  ],
  campfire: [
    'Charred Map Scrap: "Six Guardians hold the Keys—from the Abyssal Shark in deep waters to the Dune Lion in golden sands."',
    'Traveler Note: "Tip: Every Key you claim sharpens your blade for the final confrontation."',
  ],
  ancient_ruins: [
    'Carved Tablet: "When all Six Keys unite, the Apex Hunter shall descend to seize the wilds."',
    'Carved Tablet: "Ocean, Beach, Meadow, Forest, Desert, Snow—each realm hides a Guardian."',
  ],
  forest_shrine: [
    'Shrine Blessing: "Protect the creatures of Trailbit, and they will fight beside you up to six strong."',
    'Shrine Ribbon: "Beware the Elder Bengal Tiger in the deep forest lairs."',
  ],
  desert_oasis_well: [
    'Carved Stone: "The Dune Lion prowls far from the oasis—bring your strongest squad."',
    'Traveler Note: "Even in the hottest dunes, a Giant Crocodile guards the distant beaches."',
  ],
  log_wall: [
    'Builder Note: "Sturdy stacked oak logs—strong enough to shelter your rescue base from wild predators."',
  ],
  wood_fence: [
    'Rescuer Note: "Wooden rails keep healed wildlife safe inside your sanctuary enclosure."',
  ],
  torch: [
    'Campfire Tip: "Place torches around camp to push back the night darkness."',
  ],
};

export function pickLoreForTile(
  structure: StructureId,
  wx: number,
  wy: number
): string {
  const list = LORE_FRAGMENTS[structure];
  const idx = Math.abs(wx * 31 + wy * 17) % list.length;
  return list[idx];
}
