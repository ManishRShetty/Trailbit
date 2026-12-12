import { CRITTER_CATALOG } from './biomes';
import { WorldEntity } from './types';
import { InfiniteWorldGenerator } from './worldGen';

export interface WildlifeEvent {
  text: string;
  x: number;
  y: number;
}

function canAnimalStep(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  nx: number,
  ny: number
): boolean {
  const def = CRITTER_CATALOG[ent.kind];
  if (def.canFly) return true;
  const tile = gen.getTile(Math.floor(nx), Math.floor(ny));
  if (tile.solid) return false;
  if (tile.biome === 'ocean' && !def.canSwim) return false;
  return true;
}

export function updateEcosystem(
  entities: WorldEntity[],
  gen: InfiniteWorldGenerator,
  dt: number,
  onEvent?: (ev: WildlifeEvent) => void
): void {
  for (const ent of entities) {
    if (!ent.alive) {
      ent.respawnTimer -= dt;
      if (ent.respawnTimer <= 0) {
        ent.alive = true;
        ent.x = ent.homeX;
        ent.y = ent.homeY;
        ent.state = 'idle';
        ent.stateTimer = 1.0;
      }
      continue;
    }

    const def = CRITTER_CATALOG[ent.kind];
    ent.stateTimer -= dt;

    // 1. Check if a predator that hunts this animal is nearby -> FLEE
    let nearestPredator: WorldEntity | null = null;
    let nearestPredDist = 5.5;
    for (const other of entities) {
      if (!other.alive || other.id === ent.id) continue;
      const otherDef = CRITTER_CATALOG[other.kind];
      if (
        otherDef.hunts.includes(ent.kind) &&
        (other.state === 'chase' || other.state === 'ambush' || other.state === 'wander')
      ) {
        const d = Math.hypot(other.x - ent.x, other.y - ent.y);
        if (d < nearestPredDist) {
          nearestPredDist = d;
          nearestPredator = other;
        }
      }
    }

    if (nearestPredator && nearestPredDist < 4.5) {
      ent.state = 'flee';
      const dx = ent.x - nearestPredator.x;
      const dy = ent.y - nearestPredator.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = ent.x + (dx / len) * def.chaseSpeed * dt;
      const ny = ent.y + (dy / len) * def.chaseSpeed * dt;
      if (canAnimalStep(gen, ent, nx, ny)) {
        ent.x = nx;
        ent.y = ny;
      }
      continue;
    }

    // 2. Predator hunting / ambush logic
    if (def.hunts.length > 0 && ent.state !== 'rest') {
      let nearestPrey: WorldEntity | null = null;
      let nearestPreyDist = 7.5;

      for (const other of entities) {
        if (!other.alive || other.id === ent.id) continue;
        if (!def.hunts.includes(other.kind)) continue;
        const d = Math.hypot(other.x - ent.x, other.y - ent.y);
        if (d < nearestPreyDist) {
          nearestPreyDist = d;
          nearestPrey = other;
        }
      }

      if (nearestPrey) {
        if (
          def.ambushPredator &&
          ent.state !== 'chase' &&
          nearestPreyDist > 3.0
        ) {
          // Crouch & wait in ambush before pouncing
          if (ent.state !== 'ambush') {
            ent.state = 'ambush';
            ent.stateTimer = 1.6;
          } else if (ent.stateTimer <= 0) {
            ent.state = 'chase';
            ent.stateTimer = 4.5;
          }
          continue;
        }

        // Active chase!
        ent.state = 'chase';
        const dx = nearestPrey.x - ent.x;
        const dy = nearestPrey.y - ent.y;
        const dist = Math.hypot(dx, dy) || 1;

        if (dist < 0.65) {
          nearestPrey.alive = false;
          nearestPrey.respawnTimer = 25;
          ent.state = 'rest';
          ent.stateTimer = 6.5;
          onEvent?.({
            text: `${ent.name} caught a ${nearestPrey.name}!`,
            x: ent.x,
            y: ent.y,
          });
          continue;
        }

        const nx = ent.x + (dx / dist) * def.chaseSpeed * dt;
        const ny = ent.y + (dy / dist) * def.chaseSpeed * dt;
        if (canAnimalStep(gen, ent, nx, ny)) {
          ent.x = nx;
          ent.y = ny;
        }
        continue;
      }
    }

    // 3. Default idle / rest / wander loop
    if (ent.state === 'rest') {
      if (ent.stateTimer <= 0) {
        ent.state = 'idle';
        ent.stateTimer = 1.0;
      }
      continue;
    }

    if (ent.state === 'flee' || ent.state === 'chase' || ent.state === 'ambush') {
      ent.state = 'idle';
      ent.stateTimer = 0.8 + Math.random() * 1.2;
      continue;
    }

    if (ent.state === 'wander') {
      if (ent.stateTimer <= 0) {
        ent.state = 'idle';
        ent.stateTimer = 0.8 + Math.random() * 2.0;
      } else {
        const nx = ent.x + ent.vx * dt;
        const ny = ent.y + ent.vy * dt;
        const distHome = Math.hypot(nx - ent.homeX, ny - ent.homeY);
        if (distHome < 5.5 && canAnimalStep(gen, ent, nx, ny)) {
          ent.x = nx;
          ent.y = ny;
        } else {
          ent.state = 'idle';
          ent.stateTimer = 0.8 + Math.random() * 1.5;
        }
      }
    } else {
      // idle
      if (ent.stateTimer <= 0) {
        const angle = Math.random() * Math.PI * 2;
        ent.vx = Math.cos(angle) * def.speed;
        ent.vy = Math.sin(angle) * def.speed;
        ent.state = 'wander';
        ent.stateTimer = 0.8 + Math.random() * 1.6;
      }
    }
  }
}
