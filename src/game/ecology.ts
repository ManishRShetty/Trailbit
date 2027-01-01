import { BOSS_CATALOG } from './bosses';
import { CRITTER_CATALOG, getCritterStats } from './biomes';
import { boxesOverlap, getHitbox } from './hitboxes';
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
  if (ent.isCompanion) {
    return {
      speed: 1.4,
      chaseSpeed: 2.8,
      canSwim: false,
      canFly: false,
      hunts: [] as CritterId[],
      ambushPredator: false,
      hostileInSurvival: false,
      attackDamage: 12,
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
  const entKey = ent.isBoss && ent.bossId ? ent.bossId : ent.kind;
  const hb = getHitbox(entKey, ent.facing);
  const minTx = Math.floor(nx + hb.offsetX - hb.halfW);
  const maxTx = Math.floor(nx + hb.offsetX + hb.halfW);
  const minTy = Math.floor(ny + hb.offsetY - hb.halfH);
  const maxTy = Math.floor(ny + hb.offsetY + hb.halfH);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const tile = gen.getTile(tx, ty);
      if (tile.biome === 'ocean' && !meta.canSwim && !ent.tamed) return false;
      if (tile.solid) {
        const obsKey = tile.prop ?? tile.structure ?? 'rock';
        const obsHb = getHitbox(obsKey);
        if (boxesOverlap(nx, ny, hb, tx + 0.5, ty + 0.5, obsHb)) {
          return false;
        }
      }
    }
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

function isTileWalkableForAnimal(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  tx: number,
  ty: number
): boolean {
  const meta = getEntityMeta(ent);
  if (meta.canFly || ent.bossId === 'apex_hunter') return true;
  const tile = gen.getTile(tx, ty);
  if (tile.solid) return false;
  if (tile.biome === 'ocean' && !meta.canSwim && !ent.tamed) return false;
  return true;
}

interface CachedPath {
  goalTx: number;
  goalTy: number;
  waypoints: { x: number; y: number }[];
  expiresAt: number;
}

const animalPathCache = new WeakMap<WorldEntity, CachedPath>();

function findPathAStar(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): { x: number; y: number }[] {
  const stx = Math.floor(startX);
  const sty = Math.floor(startY);
  const gtx = Math.floor(goalX);
  const gty = Math.floor(goalY);
  if (stx === gtx && sty === gty) return [{ x: goalX, y: goalY }];

  const key = (x: number, y: number) => `${x},${y}`;
  const open: { x: number; y: number; g: number; f: number }[] = [
    { x: stx, y: sty, g: 0, f: Math.hypot(gtx - stx, gty - sty) },
  ];
  const gScore = new Map<string, number>([[key(stx, sty), 0]]);
  const cameFrom = new Map<string, { x: number; y: number }>();
  const closed = new Set<string>();

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ];

  let bestNode = { x: stx, y: sty, dist: Math.hypot(gtx - stx, gty - sty) };
  let iterations = 0;

  while (open.length > 0 && iterations < 160) {
    iterations++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    const cKey = key(curr.x, curr.y);
    if (closed.has(cKey)) continue;
    closed.add(cKey);

    const dToGoal = Math.hypot(gtx - curr.x, gty - curr.y);
    if (dToGoal < bestNode.dist) {
      bestNode = { x: curr.x, y: curr.y, dist: dToGoal };
    }

    if (curr.x === gtx && curr.y === gty) {
      bestNode = { x: gtx, y: gty, dist: 0 };
      break;
    }

    for (const [dx, dy, cost] of dirs) {
      const nx = curr.x + dx;
      const ny = curr.y + dy;
      const nKey = key(nx, ny);
      if (closed.has(nKey)) continue;
      if (Math.abs(nx - stx) > 14 || Math.abs(ny - sty) > 14) continue;

      const isGoal = nx === gtx && ny === gty;
      if (!isGoal && !isTileWalkableForAnimal(gen, ent, nx, ny)) continue;

      // Prevent diagonal corner clipping through solid trees/rocks
      if (dx !== 0 && dy !== 0) {
        if (
          !isTileWalkableForAnimal(gen, ent, curr.x + dx, curr.y) ||
          !isTileWalkableForAnimal(gen, ent, curr.x, curr.y + dy)
        ) {
          continue;
        }
      }

      const tentativeG = curr.g + cost;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        gScore.set(nKey, tentativeG);
        cameFrom.set(nKey, { x: curr.x, y: curr.y });
        open.push({
          x: nx,
          y: ny,
          g: tentativeG,
          f: tentativeG + Math.hypot(gtx - nx, gty - ny),
        });
      }
    }
  }

  const path: { x: number; y: number }[] = [];
  let trace: { x: number; y: number } | undefined = {
    x: bestNode.x,
    y: bestNode.y,
  };
  while (trace && !(trace.x === stx && trace.y === sty)) {
    path.push({ x: trace.x + 0.5, y: trace.y + 0.5 });
    trace = cameFrom.get(key(trace.x, trace.y));
  }
  path.reverse();
  if (bestNode.x === gtx && bestNode.y === gty && path.length > 0) {
    path[path.length - 1] = { x: goalX, y: goalY };
  }
  return path;
}

function moveAnimalToward(
  gen: InfiniteWorldGenerator,
  ent: WorldEntity,
  targetX: number,
  targetY: number,
  speed: number,
  dt: number
): void {
  const dxDirect = targetX - ent.x;
  const dyDirect = targetY - ent.y;
  const distDirect = Math.hypot(dxDirect, dyDirect);
  if (distDirect < 0.001) return;

  const meta = getEntityMeta(ent);
  if (meta.canFly || ent.bossId === 'apex_hunter') {
    updateFacing(ent, dxDirect, dyDirect);
    ent.vx = (dxDirect / distDirect) * speed;
    ent.vy = (dyDirect / distDirect) * speed;
    ent.x += ent.vx * dt;
    ent.y += ent.vy * dt;
    return;
  }

  // Fast path: if straight line 1.6 tiles ahead is completely clear, go direct
  const stepCheck = Math.min(0.85, distDirect);
  const directClear =
    canAnimalStep(
      gen,
      ent,
      ent.x + (dxDirect / distDirect) * stepCheck,
      ent.y + (dyDirect / distDirect) * stepCheck
    ) &&
    canAnimalStep(
      gen,
      ent,
      ent.x + (dxDirect / distDirect) * Math.min(1.6, distDirect),
      ent.y + (dyDirect / distDirect) * Math.min(1.6, distDirect)
    );

  if (directClear) {
    updateFacing(ent, dxDirect, dyDirect);
    ent.vx = (dxDirect / distDirect) * speed;
    ent.vy = (dyDirect / distDirect) * speed;
    stepAnimalWithSlide(gen, ent, ent.vx * dt, ent.vy * dt);
    return;
  }

  // Otherwise use cached A* pathfinding around trees/rocks/water
  const now = performance.now();
  const gtx = Math.floor(targetX);
  const gty = Math.floor(targetY);
  let cached = animalPathCache.get(ent);
  if (
    !cached ||
    cached.expiresAt < now ||
    Math.abs(cached.goalTx - gtx) > 1 ||
    Math.abs(cached.goalTy - gty) > 1 ||
    cached.waypoints.length === 0
  ) {
    cached = {
      goalTx: gtx,
      goalTy: gty,
      waypoints: findPathAStar(gen, ent, ent.x, ent.y, targetX, targetY),
      expiresAt: now + 450,
    };
    animalPathCache.set(ent, cached);
  }

  while (
    cached.waypoints.length > 1 &&
    Math.hypot(cached.waypoints[0].x - ent.x, cached.waypoints[0].y - ent.y) < 0.35
  ) {
    cached.waypoints.shift();
  }

  const wp = cached.waypoints[0];
  if (wp) {
    const wx = wp.x - ent.x;
    const wy = wp.y - ent.y;
    const wDist = Math.hypot(wx, wy) || 1;
    updateFacing(ent, wx, wy);
    ent.vx = (wx / wDist) * speed;
    ent.vy = (wy / wDist) * speed;
    if (!stepAnimalWithSlide(gen, ent, ent.vx * dt, ent.vy * dt)) {
      cached.expiresAt = 0; // force repath if blocked
    }
  } else {
    updateFacing(ent, dxDirect, dyDirect);
    stepAnimalWithSlide(
      gen,
      ent,
      (dxDirect / distDirect) * speed * dt,
      (dyDirect / distDirect) * speed * dt
    );
  }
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
          moveAnimalToward(gen, ent, threat.x, threat.y, def.chaseSpeed, dt);
        }
        continue;
      }

      // Follow player gently
      ent.state = 'follow_player';
      if (distToPlayer > 2.2) {
        const moveSpeed = distToPlayer > 5 ? def.chaseSpeed : def.speed * 1.3;
        moveAnimalToward(gen, ent, ctx.playerX, ctx.playerY, moveSpeed, dt);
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
          moveAnimalToward(gen, ent, ctx.playerX, ctx.playerY, def.chaseSpeed, dt);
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
          moveAnimalToward(gen, ent, rival.x, rival.y, def.chaseSpeed, dt);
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
          moveAnimalToward(gen, ent, threat.x, threat.y, def.chaseSpeed, dt);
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
      moveAnimalToward(
        gen,
        ent,
        ent.x + (dx / len) * 4.0,
        ent.y + (dy / len) * 4.0,
        def.chaseSpeed,
        dt
      );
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

        moveAnimalToward(
          gen,
          ent,
          nearestPrey.x,
          nearestPrey.y,
          def.chaseSpeed,
          dt
        );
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
