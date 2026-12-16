import { WebSocketServer } from 'ws';

const PORT = Number(process.env.WS_PORT || 3001);
const wss = new WebSocketServer({ port: PORT });

/** @type {Map<string, { ws: any, id: string, name: string, room: string, seed: string, x: number, y: number, facing: string, moving: boolean, swimming: boolean, swinging: boolean }>} */
const clients = new Map();

/** @type {Array<{ id: string, channel: 'global' | 'room', room?: string, senderId: string, senderName: string, text: string, ts: number }>} */
const globalChatHistory = [];
/** @type {Map<string, Array<any>>} */
const roomChatHistory = new Map();

let nextId = 1;

function sendJson(ws, payload) {
  if (ws.readyState === 1) {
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
    x: c.x,
    y: c.y,
    facing: c.facing,
    moving: c.moving,
    swimming: c.swimming,
    swinging: c.swinging,
  };
}

wss.on('connection', (ws) => {
  const id = `p${nextId++}`;
  const client = {
    ws,
    id,
    name: `Explorer-${id}`,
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

    if (data.type === 'join') {
      const prevRoom = client.room;
      const nextRoom = String(data.room || 'public').slice(0, 32);
      const nextName = String(data.name || client.name).trim().slice(0, 20) || client.name;
      const nextSeed = String(data.seed || client.seed).slice(0, 48);

      if (prevRoom && prevRoom !== nextRoom) {
        broadcastRoom(prevRoom, { type: 'player_left', id: client.id }, client.id);
      }

      client.room = nextRoom;
      client.name = nextName;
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
        senderName: client.name,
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
    }
  });

  ws.on('close', () => {
    clients.delete(id);
    broadcastRoom(client.room, { type: 'player_left', id: client.id });
  });
});

console.log(`[Trailbit WS] Listening on ws://localhost:${PORT}`);
