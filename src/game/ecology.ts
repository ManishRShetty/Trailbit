import { BOSS_CATALOG } from './bosses';
import { CRITTER_CATALOG, getCritterStats } from './biomes';
import { CritterId, GameMode, WorldEntity } from './types';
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

function getEntityMeta(ent: WorldEntity) {
  if (ent.isTribe) {
    return {
      speed: 1.4,
      chaseSpeed: 3.0,
      canSwim: false,
      canFly: false,
      hunts: ['deer', 'boar', 'bunny'] as CritterId[],
      ambushPredator: false,
      hostileInSurvival: true,
      attackDamage: 14,
    };
  }
  if (ent.isVillager) {
    const isHunter = ent.villagerRole === 'Hunter';
    return {
      speed: 1.0,
      chaseSpeed: isHunter ? 2.6 : 1.8,
      canSwim: false,
      canFly: false,
      hunts: isHunter ? (['deer', 'boar', 'bunny'] as CritterId[]) : ([] as CritterId[]),
      ambushPredator: false,
      hostileInSurvival: false,
      attackDamage: isHunter ? 12 : 8,
    };
  }
  if (ent.isBoss && ent.bossId) {
    const b = BOSS_CATALOG[ent.bossId];
    return {
      speed: b.speed,
      chaseSpeed: b.chaseSpeed,
      canSwim: Boolean(b.canSwim),
      canFly: Boolean(b.canFly),
      hunts: [] as CritterId[],
      ambushPredator: false,
      hostileInSurvival: true,
      attackDamage: b.attackDamage,
    };
  }
  if (ent.kind === 'dune_lion') {
    const b = BOSS_CATALOG.dune_lion;
    return {
      speed: b.speed,
      chaseSpeed: b.chaseSpeed,
      canSwim: false,
      canFly: false,
      hunts: ['deer', 'boar'] as CritterId[],
      ambushPredator: false,
      hostileInSurvival: true,
      attackDamage: 18,
    };
  }
  const cId = ent.kind as CritterId;
  const def = CRITTER_CATALOG[cId];
  const stats = getCritterStats(cId);
  const isTribeBeast = ent.faction === 'tribe';
  return {
    speed: def.speed,
    chaseSpeed: def.chaseSpeed,
    canSwim: Boolean(def.canSwim),
    canFly: Boolean(def.canFly),
    hunts: def.hunts,
    ambushPredator: Boolean(def.ambushPredator),
    hostileInSurvival: isTribeBeast ? true : stats.hostileInSurvival,
    attackDamage: isTribeBeast
      ? Math.max(14, stats.attackDamage)
      : stats.attackDamage,
  };
}

function canAnimalStep(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  nx: number,
  ny: number
): boolean {
  const meta = getEntityMeta(ent);
  if (meta.canFly || ent.bossId === 'apex_hunter') return true;
  const r = ent.isBoss ? 0.36 : 0.26;
  const corners = [
    [nx - r, ny - r],
    [nx + r, ny - r],
    [nx - r, ny + r],
    [nx + r, ny + r],
  ];
  for (const [cx, cy] of corners) {
    const tile = gen.getTile(Math.floor(cx), Math.floor(cy));
    if (tile.solid) return false;
    if (tile.biome === 'ocean' && !meta.canSwim && !ent.tamed) return false;
  }
  return true;
}

function stepAnimalWithSlide(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  dx: number,
  dy: number
): boolean {
  if (canAnimalStep(gen, ent, ent.x + dx, ent.y + dy)) {
    ent.x += dx;
    ent.y += dy;
    return true;
  }
  let moved = false;
  if (Math.abs(dx) > 0.0001 && canAnimalStep(gen, ent, ent.x + dx, ent.y)) {
    ent.x += dx;
    moved = true;
  }
  if (Math.abs(dy) > 0.0001 && canAnimalStep(gen, ent, ent.x, ent.y + dy)) {
    ent.y += dy;
    moved = true;
  }
  return moved;
}

export function updateEcosystem(
  entities: WorldEntity[],
  gen: InfiniteWorldGenerator,
  dt: number,
  ctx: EcosystemContext
): void {
  for (const ent of entities) {
    if (!ent.alive) {
      if (ent.tamed || ent.isBoss) continue;
      ent.respawnTimer -= dt;
      if (ent.respawnTimer <= 0) {
        const distFromPlayer = Math.hypot(
          ent.homeX - ctx.playerX,
          ent.homeY - ctx.playerY
        );
        if (distFromPlayer < 12) continue;
        const stats = getCritterStats(ent.kind as CritterId);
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

    const def = getEntityMeta(ent);
    const stats = def;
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

      // Look for nearby hostile threats (including bosses!) to defend the player
      let threat: WorldEntity | null = null;
      let threatDist = 8.0;
      for (const other of entities) {
        if (!other.alive || other.tamed || other.id === ent.id) continue;
        const otherMeta = getEntityMeta(other);
        const isThreat =
          other.state === 'attack_player' ||
          (ctx.mode === 'survival' &&
            otherMeta.hostileInSurvival &&
            Math.hypot(other.x - ctx.playerX, other.y - ctx.playerY) < 6.0);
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
            const baseDmg = Math.max(16, stats.attackDamage);
            const dmg = threat.isBoss ? Math.round(baseDmg * 1.25) : baseDmg;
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
          stepAnimalWithSlide(
            gen,
            ent,
            (dx / dist) * def.chaseSpeed * dt,
            (dy / dist) * def.chaseSpeed * dt
          );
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
        ent.vx = (dx / distToPlayer) * moveSpeed;
        ent.vy = (dy / distToPlayer) * moveSpeed;
        stepAnimalWithSlide(gen, ent, ent.vx * dt, ent.vy * dt);
      } else {
        ent.vx = 0;
        ent.vy = 0;
      }
      continue;
    }

    // 1. Survival mode: hostile wild animals & bosses attack player if nearby
    const aggroRange = ent.bossId === 'apex_hunter' ? 24.0 : ent.isBoss ? 7.5 : 6.0;
    const hitRange = ent.isBoss ? 1.15 : 0.95;
    if (
      ctx.mode === 'survival' &&
      stats.hostileInSurvival &&
      ent.friendship < 40
    ) {
      const distToPlayer = Math.hypot(ctx.playerX - ent.x, ctx.playerY - ent.y);
      if (distToPlayer < aggroRange) {
        ent.state = 'attack_player';

        // Boss special telegraph & lunge attack
        if (ent.isBoss) {
          if (ent.specialTelegraph && ent.specialTelegraph > 0) {
            ent.specialTelegraph -= dt;
            if (ent.specialTelegraph <= 0) {
              ent.specialTelegraph = 0;
              ent.specialCooldown = 3.2;
              const dx = ctx.playerX - ent.x;
              const dy = ctx.playerY - ent.y;
              const len = Math.hypot(dx, dy) || 1;
              updateFacing(ent, dx, dy);
              const lungeDist = Math.min(2.6, Math.max(0.8, len - 0.5));
              const nx = ent.x + (dx / len) * lungeDist;
              const ny = ent.y + (dy / len) * lungeDist;
              if (canAnimalStep(gen, ent, nx, ny)) {
                ent.x = nx;
                ent.y = ny;
              }
              const postDist = Math.hypot(ctx.playerX - ent.x, ctx.playerY - ent.y);
              if (postDist < 1.85) {
                ctx.onPlayerDamaged(
                  Math.round(stats.attackDamage * 1.45),
                  `${ent.name} (Lunge)`
                );
              }
            }
            continue;
          }

          ent.specialCooldown = (ent.specialCooldown ?? 3.5) - dt;
          if (ent.specialCooldown <= 0 && distToPlayer < 6.0 && distToPlayer > 1.2) {
            ent.specialTelegraph = 0.75;
            continue;
          }
        }

        if (distToPlayer < hitRange) {
          if (ent.attackCooldown <= 0) {
            ctx.onPlayerDamaged(stats.attackDamage, ent.name);
            ent.attackCooldown = ent.isBoss ? 0.95 : 1.25;
          }
        } else {
          const dx = ctx.playerX - ent.x;
          const dy = ctx.playerY - ent.y;
          updateFacing(ent, dx, dy);
          stepAnimalWithSlide(
            gen,
            ent,
            (dx / distToPlayer) * def.chaseSpeed * dt,
            (dy / distToPlayer) * def.chaseSpeed * dt
          );
        }
        continue;
      }
    }

    // 1b. Faction Rivalry: Tribe attacks Villagers; Villagers defend against Tribe
    if (ent.faction === 'tribe') {
      let rival: WorldEntity | null = null;
      let rivalDist = 9.0;
      for (const other of entities) {
        if (!other.alive || other.faction !== 'village' || !other.isVillager) continue;
        const d = Math.hypot(other.x - ent.x, other.y - ent.y);
        if (d < rivalDist) {
          rivalDist = d;
          rival = other;
        }
      }
      if (rival) {
        ent.state = 'chase';
        const dx = rival.x - ent.x;
        const dy = rival.y - ent.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 0.95) {
          if (ent.attackCooldown <= 0) {
            const dmg = Math.max(10, stats.attackDamage);
            rival.hp = Math.max(0, rival.hp - dmg);
            ent.attackCooldown = 1.0;
            if (rival.hp <= 0) {
              rival.alive = false;
              rival.respawnTimer = 45;
              ctx.onEvent?.({
                text: `${ent.name} defeated ${rival.name}!`,
                x: ent.x,
                y: ent.y,
              });
            }
          }
        } else {
          updateFacing(ent, dx, dy);
          const nx = ent.x + (dx / dist) * def.chaseSpeed * dt;
          const ny = ent.y + (dy / dist) * def.chaseSpeed * dt;
          if (canAnimalStep(gen, ent, nx, ny)) {
            ent.x = nx;
            ent.y = ny;
          }
        }
        continue;
      }
    } else if (ent.isVillager && ent.faction === 'village') {
      let threat: WorldEntity | null = null;
      let threatDist = 8.0;
      for (const other of entities) {
        if (!other.alive || other.faction !== 'tribe') continue;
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
        if (dist < 0.95) {
          if (ent.attackCooldown <= 0) {
            const dmg = Math.max(8, stats.attackDamage);
            threat.hp = Math.max(0, threat.hp - dmg);
            ent.attackCooldown = 1.1;
            if (threat.hp <= 0) {
              threat.alive = false;
              threat.respawnTimer = 45;
              ctx.onEvent?.({
                text: `${ent.name} defended the village from ${threat.name}!`,
                x: ent.x,
                y: ent.y,
              });
            }
          }
        } else {
          updateFacing(ent, dx, dy);
          const nx = ent.x + (dx / dist) * def.chaseSpeed * dt;
          const ny = ent.y + (dy / dist) * def.chaseSpeed * dt;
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
    if (!ent.isBoss && !ent.isVillager && !ent.isTribe) {
      for (const other of entities) {
        if (!other.alive || other.tamed || other.id === ent.id || other.isBoss) continue;
        const otherMeta = getEntityMeta(other);
        if (
          otherMeta.hunts.includes(ent.kind as CritterId) &&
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
        if (!other.alive || other.tamed || other.isBoss || other.isVillager || other.faction || other.id === ent.id) continue;
        if (!def.hunts.includes(other.kind as CritterId)) continue;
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
    if (getEntityMeta(ent).canFly) continue;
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
