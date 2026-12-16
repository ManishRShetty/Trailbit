import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.WS_PORT || 3001);
const PROFILES_PATH = path.resolve(process.cwd(), 'server', 'profiles.json');
const wss = new WebSocketServer({ port: PORT });

/** @type {Record<string, { username: string, salt: string, hash: string, createdAt: number }>} */
let profiles = {};
try {
  if (fs.existsSync(PROFILES_PATH)) {
    profiles = JSON.parse(fs.readFileSync(PROFILES_PATH, 'utf8'));
  }
} catch {
  profiles = {};
}

function saveProfiles() {
  try {
    fs.mkdirSync(path.dirname(PROFILES_PATH), { recursive: true });
    fs.writeFileSync(PROFILES_PATH, JSON.stringify(profiles, null, 2));
  } catch {
    // Ignore disk write issues
  }
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function normalizeName(name) {
  return String(name || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 20);
}

/** @type {Map<string, any>} */
const clients = new Map();
const globalChatHistory = [];
/** @type {Map<string, Array<any>>} */
const roomChatHistory = new Map();
/** @type {Map<string, any>} */
const activeBattles = new Map();

let nextId = 1;

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room, payload, excludeId = null) {
  const msg = JSON.stringify(payload);
  for (const client of clients.values()) {
    if (client.room === room && client.id !== excludeId && client.ws.readyState === 1) {
      client.ws.send(msg);
    }
  }
}

function broadcastGlobal(payload) {
  const msg = JSON.stringify(payload);
  for (const client of clients.values()) {
    if (client.ws.readyState === 1) {
      client.ws.send(msg);
    }
  }
}

function publicPlayer(c) {
  return {
    id: c.id,
    name: c.name,
    registered: c.registered,
    x: c.x,
    y: c.y,
    facing: c.facing,
    moving: c.moving,
    swimming: c.swimming,
    swinging: c.swinging,
  };
}

function sanitizeSquad(squad) {
  if (!Array.isArray(squad) || squad.length === 0) {
    return [
      { kind: 'bunny', name: 'Meadow Bunny', hp: 50, maxHp: 50, atk: 12 },
    ];
  }
  return squad.slice(0, 6).map((a) => ({
    kind: String(a.kind || 'bunny'),
    name: String(a.name || 'Companion').slice(0, 24),
    hp: Math.max(20, Number(a.maxHp) || 50),
    maxHp: Math.max(20, Number(a.maxHp) || 50),
    atk: Math.max(8, Number(a.atk) || 14),
  }));
}

function resolveBattleTurn(battle) {
  const p1 = battle.p1;
  const p2 = battle.p2;
  const a1 = p1.squad[p1.activeIdx];
  const a2 = p2.squad[p2.activeIdx];
  const logs = [];

  const applyMove = (attackerName, actor, move, defenderName, target) => {
    if (actor.hp <= 0) return;
    if (move.type === 'switch') {
      return;
    }
    if (move.type === 'guard') {
      const heal = Math.min(actor.maxHp - actor.hp, 8);
      actor.hp += heal;
      logs.push(`${attackerName}'s ${actor.name} braced and recovered ${heal} HP!`);
      return;
    }
    if (move.type === 'heavy') {
      if (Math.random() < 0.25) {
        logs.push(`${attackerName}'s ${actor.name} used Fierce Pounce — missed!`);
        return;
      }
      const raw = Math.round(actor.atk * 1.55);
      const dmg = defenderGuarding(defenderName) ? Math.max(3, Math.round(raw * 0.4)) : raw;
      target.hp = Math.max(0, target.hp - dmg);
      logs.push(`${attackerName}'s ${actor.name} landed Fierce Pounce on ${target.name} for ${dmg} DMG!`);
      return;
    }
    // normal strike
    const dmg = defenderGuarding(defenderName)
      ? Math.max(2, Math.round(actor.atk * 0.45))
      : actor.atk;
    target.hp = Math.max(0, target.hp - dmg);
    logs.push(`${attackerName}'s ${actor.name} struck ${target.name} for ${dmg} DMG!`);
  };

  function defenderGuarding(who) {
    return who === p1.name ? p1.pendingMove?.type === 'guard' : p2.pendingMove?.type === 'guard';
  }

  // Handle switches first
  if (p1.pendingMove?.type === 'switch') {
    const idx = Number(p1.pendingMove.index);
    if (p1.squad[idx] && p1.squad[idx].hp > 0) {
      p1.activeIdx = idx;
      logs.push(`${p1.name} sent out ${p1.squad[idx].name}!`);
    }
  }
  if (p2.pendingMove?.type === 'switch') {
    const idx = Number(p2.pendingMove.index);
    if (p2.squad[idx] && p2.squad[idx].hp > 0) {
      p2.activeIdx = idx;
      logs.push(`${p2.name} sent out ${p2.squad[idx].name}!`);
    }
  }

  const curA1 = p1.squad[p1.activeIdx];
  const curA2 = p2.squad[p2.activeIdx];
  applyMove(p1.name, curA1, p1.pendingMove, p2.name, curA2);
  applyMove(p2.name, curA2, p2.pendingMove, p1.name, curA1);

  // Auto-advance fainted active animals
  if (curA1.hp <= 0) {
    logs.push(`${p1.name}'s ${curA1.name} fainted!`);
    const nextIdx = p1.squad.findIndex((x) => x.hp > 0);
    if (nextIdx !== -1) p1.activeIdx = nextIdx;
  }
  if (curA2.hp <= 0) {
    logs.push(`${p2.name}'s ${curA2.name} fainted!`);
    const nextIdx = p2.squad.findIndex((x) => x.hp > 0);
    if (nextIdx !== -1) p2.activeIdx = nextIdx;
  }

  const p1Alive = p1.squad.some((x) => x.hp > 0);
  const p2Alive = p2.squad.some((x) => x.hp > 0);
  let winner = null;
  if (!p1Alive && !p2Alive) winner = 'Draw';
  else if (!p2Alive) winner = p1.name;
  else if (!p1Alive) winner = p2.name;

  p1.pendingMove = null;
  p2.pendingMove = null;
  battle.turn += 1;
  battle.logs = logs;
  battle.winner = winner;

  const c1 = clients.get(p1.id);
  const c2 = clients.get(p2.id);
  const payload = {
    type: 'battle_update',
    battle: {
      id: battle.id,
      turn: battle.turn,
      p1: { id: p1.id, name: p1.name, activeIdx: p1.activeIdx, squad: p1.squad },
      p2: { id: p2.id, name: p2.name, activeIdx: p2.activeIdx, squad: p2.squad },
      logs,
      winner,
    },
  };
  sendJson(c1?.ws, payload);
  sendJson(c2?.ws, payload);

  if (winner) {
    activeBattles.delete(battle.id);
    const entry = {
      id: `${Date.now()}-battle`,
      channel: 'room',
      room: battle.room,
      senderId: 'system',
      senderName: 'Arena',
      text:
        winner === 'Draw'
          ? `Squad Battle between ${p1.name} and ${p2.name} ended in a draw!`
          : `${winner} won the Squad Battle!`,
      ts: Date.now(),
    };
    broadcastRoom(battle.room, { type: 'chat', message: entry });
  }
}

wss.on('connection', (ws) => {
  const id = `p${nextId++}`;
  const client = {
    ws,
    id,
    name: `Guest-${id}`,
    registered: false,
    room: 'public',
    seed: 'cozy-meadow',
    x: 0.5,
    y: 0.5,
    facing: 'down',
    moving: false,
    swimming: false,
    swinging: false,
  };
  clients.set(id, client);

  ws.on('message', (raw) => {
    let data;
    try {
      data = JSON.parse(String(raw));
    } catch {
      return;
    }

    // Showdown-style Profile Auth: register, login, or guest rename
    if (data.type === 'register') {
      const clean = normalizeName(data.username);
      const password = String(data.password || '');
      if (clean.length < 2 || password.length < 3) {
        sendJson(ws, {
          type: 'auth_result',
          ok: false,
          error: 'Username (2+ chars) and password (3+ chars) required.',
        });
        return;
      }
      const key = clean.toLowerCase();
      if (profiles[key]) {
        sendJson(ws, {
          type: 'auth_result',
          ok: false,
          error: `"${clean}" is already registered. Log in instead.`,
        });
        return;
      }
      const salt = crypto.randomBytes(16).toString('hex');
      profiles[key] = {
        username: clean,
        salt,
        hash: hashPassword(password, salt),
        createdAt: Date.now(),
      };
      saveProfiles();
      client.name = clean;
      client.registered = true;
      sendJson(ws, {
        type: 'auth_result',
        ok: true,
        username: clean,
        registered: true,
      });
      broadcastRoom(client.room, { type: 'player_state', player: publicPlayer(client) }, client.id);
      return;
    }

    if (data.type === 'login') {
      const clean = normalizeName(data.username);
      const password = String(data.password || '');
      const key = clean.toLowerCase();
      const prof = profiles[key];
      if (!prof) {
        sendJson(ws, {
          type: 'auth_result',
          ok: false,
          error: `"${clean}" is not registered yet. You can play as Guest or Register it!`,
        });
        return;
      }
      if (hashPassword(password, prof.salt) !== prof.hash) {
        sendJson(ws, {
          type: 'auth_result',
          ok: false,
          error: 'Incorrect password.',
        });
        return;
      }
      client.name = prof.username;
      client.registered = true;
      sendJson(ws, {
        type: 'auth_result',
        ok: true,
        username: prof.username,
        registered: true,
      });
      broadcastRoom(client.room, { type: 'player_state', player: publicPlayer(client) }, client.id);
      return;
    }

    if (data.type === 'set_guest_name') {
      const clean = normalizeName(data.username);
      if (clean.length < 2) {
        sendJson(ws, {
          type: 'auth_result',
          ok: false,
          error: 'Guest name must be at least 2 characters.',
        });
        return;
      }
      const key = clean.toLowerCase();
      if (profiles[key]) {
        sendJson(ws, {
          type: 'auth_result',
          ok: false,
          requiresPassword: true,
          error: `"${clean}" is a registered username. Enter its password to log in.`,
        });
        return;
      }
      client.name = clean;
      client.registered = false;
      sendJson(ws, {
        type: 'auth_result',
        ok: true,
        username: clean,
        registered: false,
      });
      broadcastRoom(client.room, { type: 'player_state', player: publicPlayer(client) }, client.id);
      return;
    }

    if (data.type === 'join') {
      const prevRoom = client.room;
      const nextRoom = String(data.room || 'public').slice(0, 32);
      const requestedName = normalizeName(data.name);
      if (requestedName && !profiles[requestedName.toLowerCase()]) {
        client.name = requestedName;
        client.registered = false;
      }
      const nextSeed = String(data.seed || client.seed).slice(0, 48);

      if (prevRoom && prevRoom !== nextRoom) {
        broadcastRoom(prevRoom, { type: 'player_left', id: client.id }, client.id);
      }

      client.room = nextRoom;
      client.seed = nextSeed;
      if (typeof data.x === 'number') client.x = data.x;
      if (typeof data.y === 'number') client.y = data.y;
      if (typeof data.facing === 'string') client.facing = data.facing;

      const roomPlayers = [];
      for (const other of clients.values()) {
        if (other.room === client.room && other.id !== client.id) {
          roomPlayers.push(publicPlayer(other));
        }
      }

      sendJson(ws, {
        type: 'welcome',
        id: client.id,
        name: client.name,
        registered: client.registered,
        room: client.room,
        seed: client.seed,
        players: roomPlayers,
        globalChat: globalChatHistory.slice(-30),
        roomChat: (roomChatHistory.get(client.room) || []).slice(-30),
      });

      broadcastRoom(
        client.room,
        { type: 'player_joined', player: publicPlayer(client) },
        client.id
      );
      return;
    }

    if (data.type === 'state') {
      if (typeof data.x === 'number') client.x = data.x;
      if (typeof data.y === 'number') client.y = data.y;
      if (typeof data.facing === 'string') client.facing = data.facing;
      client.moving = Boolean(data.moving);
      client.swimming = Boolean(data.swimming);
      client.swinging = Boolean(data.swinging);

      broadcastRoom(
        client.room,
        { type: 'player_state', player: publicPlayer(client) },
        client.id
      );
      return;
    }

    if (data.type === 'chat') {
      const text = String(data.text || '').trim().slice(0, 200);
      if (!text) return;
      const channel = data.channel === 'room' ? 'room' : 'global';
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        channel,
        room: channel === 'room' ? client.room : undefined,
        senderId: client.id,
        senderName: client.registered ? `★ ${client.name}` : client.name,
        text,
        ts: Date.now(),
      };

      if (channel === 'global') {
        globalChatHistory.push(entry);
        if (globalChatHistory.length > 50) globalChatHistory.shift();
        broadcastGlobal({ type: 'chat', message: entry });
      } else {
        const list = roomChatHistory.get(client.room) || [];
        list.push(entry);
        if (list.length > 50) list.shift();
        roomChatHistory.set(client.room, list);
        broadcastRoom(client.room, { type: 'chat', message: entry });
      }
      return;
    }

    // Squad PvP Battle Protocol
    if (data.type === 'challenge') {
      const target = clients.get(String(data.targetId || ''));
      if (!target || target.room !== client.room || target.id === client.id) return;
      const battleId = `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      activeBattles.set(battleId, {
        id: battleId,
        room: client.room,
        turn: 1,
        p1: {
          id: client.id,
          name: client.name,
          activeIdx: 0,
          squad: sanitizeSquad(data.squad),
          pendingMove: null,
        },
        p2: {
          id: target.id,
          name: target.name,
          activeIdx: 0,
          squad: null,
          pendingMove: null,
        },
      });
      sendJson(target.ws, {
        type: 'battle_invite',
        battleId,
        fromId: client.id,
        fromName: client.name,
      });
      return;
    }

    if (data.type === 'challenge_response') {
      const battle = activeBattles.get(String(data.battleId || ''));
      if (!battle || battle.p2.id !== client.id) return;
      const c1 = clients.get(battle.p1.id);
      if (!data.accept) {
        activeBattles.delete(battle.id);
        sendJson(c1?.ws, { type: 'battle_declined', byName: client.name });
        return;
      }
      battle.p2.squad = sanitizeSquad(data.squad);
      const initPayload = {
        type: 'battle_update',
        battle: {
          id: battle.id,
          turn: battle.turn,
          p1: {
            id: battle.p1.id,
            name: battle.p1.name,
            activeIdx: 0,
            squad: battle.p1.squad,
          },
          p2: {
            id: battle.p2.id,
            name: battle.p2.name,
            activeIdx: 0,
            squad: battle.p2.squad,
          },
          logs: [`Squad Battle started: ${battle.p1.name} vs ${battle.p2.name}!`],
          winner: null,
        },
      };
      sendJson(c1?.ws, initPayload);
      sendJson(ws, initPayload);
      return;
    }

    if (data.type === 'battle_move') {
      const battle = activeBattles.get(String(data.battleId || ''));
      if (!battle) return;
      if (battle.p1.id === client.id) {
        battle.p1.pendingMove = data.move || { type: 'strike' };
      } else if (battle.p2.id === client.id) {
        battle.p2.pendingMove = data.move || { type: 'strike' };
      } else {
        return;
      }
      if (battle.p1.pendingMove && battle.p2.pendingMove) {
        resolveBattleTurn(battle);
      }
    }
  });

  ws.on('close', () => {
    clients.delete(id);
    broadcastRoom(client.room, { type: 'player_left', id: client.id });
  });
});

console.log(`[Trailbit WS] Listening on ws://localhost:${PORT}`);
