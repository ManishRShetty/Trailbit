import { CRITTER_CATALOG, getCritterStats } from './biomes';
import { GameMode, WorldEntity } from './types';
import { InfiniteWorldGenerator } from './worldGen';

export interface WildlifeEvent {
  text: string;
  x: number;
  y: number;
}

export interface EcosystemContext {
  mode: GameMode;
  playerX: number;
  playerY: number;
  onPlayerDamaged: (amount: number, attackerName: string) => void;
  onEvent?: (ev: WildlifeEvent) => void;
}

function updateFacing(ent: WorldEntity, dx: number, dy: number): void {
  if (Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) > 0.001) {
    ent.facing = dx > 0 ? 'right' : 'left';
  } else if (Math.abs(dy) > 0.001) {
    ent.facing = dy > 0 ? 'down' : 'up';
  }
}

function canAnimalStep(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  nx: number,
  ny: number
): boolean {
  const def = CRITTER_CATALOG[ent.kind];
  if (def.canFly || ent.tamed) return true;
  const tile = gen.getTile(Math.floor(nx), Math.floor(ny));
  if (tile.solid) return false;
  if (tile.biome === 'ocean' && !def.canSwim) return false;
  return true;
}

export function updateEcosystem(
  entities: WorldEntity[],
  gen: InfiniteWorldGenerator,
  dt: number,
  ctx: EcosystemContext
): void {
  for (const ent of entities) {
    if (!ent.alive) {
      if (ent.tamed) continue;
      ent.respawnTimer -= dt;
      if (ent.respawnTimer <= 0) {
        const stats = getCritterStats(ent.kind);
        ent.alive = true;
        ent.hp = stats.maxHp;
        ent.maxHp = stats.maxHp;
        ent.friendship = 0;
        ent.x = ent.homeX;
        ent.y = ent.homeY;
        ent.state = 'idle';
        ent.stateTimer = 1.0;
      }
      continue;
    }

    const def = CRITTER_CATALOG[ent.kind];
    const stats = getCritterStats(ent.kind);
    ent.stateTimer -= dt;
    if (ent.attackCooldown > 0) {
      ent.attackCooldown -= dt;
    }

    // Friendship bar decays slowly until permanently tamed at 100
    if (!ent.tamed && ent.friendship > 0) {
      ent.friendship = Math.max(0, ent.friendship - 1.6 * dt);
    }

    // 0. Tamed companion behavior: protect player & follow player
    if (ent.tamed) {
      const distToPlayer = Math.hypot(ctx.playerX - ent.x, ctx.playerY - ent.y);
      if (distToPlayer > 18) {
        ent.x = ctx.playerX + 1.2;
        ent.y = ctx.playerY + 1.2;
      }

      // Look for nearby hostile threats to defend the player
      let threat: WorldEntity | null = null;
      let threatDist = 7.0;
      for (const other of entities) {
        if (!other.alive || other.tamed || other.id === ent.id) continue;
        const otherStats = getCritterStats(other.kind);
        const isThreat =
          other.state === 'attack_player' ||
          (ctx.mode === 'survival' &&
            otherStats.hostileInSurvival &&
            Math.hypot(other.x - ctx.playerX, other.y - ctx.playerY) < 5.5);
        if (!isThreat) continue;

        const d = Math.hypot(other.x - ent.x, other.y - ent.y);
        if (d < threatDist) {
          threatDist = d;
          threat = other;
        }
      }

      if (threat) {
        ent.state = 'chase';
        const dx = threat.x - ent.x;
        const dy = threat.y - ent.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 0.85) {
          if (ent.attackCooldown <= 0) {
            const dmg = Math.max(14, stats.attackDamage);
            threat.hp = Math.max(0, threat.hp - dmg);
            ent.attackCooldown = 0.9;
            if (threat.hp <= 0) {
              threat.alive = false;
              threat.respawnTimer = 25;
              ctx.onEvent?.({
                text: `Your ${ent.name} protected you from ${threat.name}!`,
                x: ent.x,
                y: ent.y,
              });
            }
          }
        } else {
          updateFacing(ent, dx, dy);
          ent.x += (dx / dist) * def.chaseSpeed * dt;
          ent.y += (dy / dist) * def.chaseSpeed * dt;
        }
        continue;
      }

      // Follow player gently
      ent.state = 'follow_player';
      if (distToPlayer > 2.2) {
        const dx = ctx.playerX - ent.x;
        const dy = ctx.playerY - ent.y;
        updateFacing(ent, dx, dy);
        const moveSpeed = distToPlayer > 5 ? def.chaseSpeed : def.speed * 1.3;
        ent.x += (dx / distToPlayer) * moveSpeed * dt;
        ent.y += (dy / distToPlayer) * moveSpeed * dt;
      }
      continue;
    }

    // 1. Survival mode: hostile wild animals attack player if nearby (unless calmed by feeding)
    if (
      ctx.mode === 'survival' &&
      stats.hostileInSurvival &&
      ent.friendship < 40
    ) {
      const distToPlayer = Math.hypot(ctx.playerX - ent.x, ctx.playerY - ent.y);
      if (distToPlayer < 6.0) {
        ent.state = 'attack_player';
        if (distToPlayer < 0.95) {
          if (ent.attackCooldown <= 0) {
            ctx.onPlayerDamaged(stats.attackDamage, ent.name);
            ent.attackCooldown = 1.25;
          }
        } else {
          const dx = ctx.playerX - ent.x;
          const dy = ctx.playerY - ent.y;
          updateFacing(ent, dx, dy);
          const nx = ent.x + (dx / distToPlayer) * def.chaseSpeed * dt;
          const ny = ent.y + (dy / distToPlayer) * def.chaseSpeed * dt;
          if (canAnimalStep(gen, ent, nx, ny)) {
            ent.x = nx;
            ent.y = ny;
          }
        }
        continue;
      }
    }

    // 2. Check if a predator that hunts this animal is nearby -> FLEE
    let nearestPredator: WorldEntity | null = null;
    let nearestPredDist = 5.5;
    for (const other of entities) {
      if (!other.alive || other.tamed || other.id === ent.id) continue;
      const otherDef = CRITTER_CATALOG[other.kind];
      if (
        otherDef.hunts.includes(ent.kind) &&
        (other.state === 'chase' ||
          other.state === 'ambush' ||
          other.state === 'wander')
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
      updateFacing(ent, dx, dy);
      const nx = ent.x + (dx / len) * def.chaseSpeed * dt;
      const ny = ent.y + (dy / len) * def.chaseSpeed * dt;
      if (canAnimalStep(gen, ent, nx, ny)) {
        ent.x = nx;
        ent.y = ny;
      }
      continue;
    }

    // 3. Predator hunting / ambush logic against wild prey
    if (def.hunts.length > 0 && ent.state !== 'rest') {
      let nearestPrey: WorldEntity | null = null;
      let nearestPreyDist = 7.5;

      for (const other of entities) {
        if (!other.alive || other.tamed || other.id === ent.id) continue;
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
          if (ent.state !== 'ambush') {
            ent.state = 'ambush';
            ent.stateTimer = 1.6;
          } else if (ent.stateTimer <= 0) {
            ent.state = 'chase';
            ent.stateTimer = 4.5;
          }
          continue;
        }

        ent.state = 'chase';
        const dx = nearestPrey.x - ent.x;
        const dy = nearestPrey.y - ent.y;
        const dist = Math.hypot(dx, dy) || 1;
        updateFacing(ent, dx, dy);

        if (dist < 0.65) {
          nearestPrey.alive = false;
          nearestPrey.respawnTimer = 25;
          ent.state = 'rest';
          ent.stateTimer = 6.5;
          ctx.onEvent?.({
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

    // 4. Default idle / rest / wander loop
    if (ent.state === 'rest') {
      if (ent.stateTimer <= 0) {
        ent.state = 'idle';
        ent.stateTimer = 1.0;
      }
      continue;
    }

    if (
      ent.state === 'flee' ||
      ent.state === 'chase' ||
      ent.state === 'ambush' ||
      ent.state === 'attack_player' ||
      ent.state === 'follow_player'
    ) {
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
      if (ent.stateTimer <= 0) {
        const angle = Math.random() * Math.PI * 2;
        ent.vx = Math.cos(angle) * def.speed;
        ent.vy = Math.sin(angle) * def.speed;
        updateFacing(ent, ent.vx, ent.vy);
        ent.state = 'wander';
        ent.stateTimer = 0.8 + Math.random() * 1.6;
      }
    }
  }

  // Keep ground/water animals from overlapping the player's hitbox
  const minPlayerDist = 0.62;
  for (const ent of entities) {
    if (!ent.alive) continue;
    if (CRITTER_CATALOG[ent.kind].canFly) continue;
    const dx = ent.x - ctx.playerX;
    const dy = ent.y - ctx.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist < minPlayerDist && dist > 0.001) {
      const push = minPlayerDist - dist;
      const nx = ent.x + (dx / dist) * push;
      const ny = ent.y + (dy / dist) * push;
      if (canAnimalStep(gen, ent, nx, ny)) {
        ent.x = nx;
        ent.y = ny;
      }
    }
  }
}
