export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  moving: boolean;
  swimming: boolean;
  swinging: boolean;
}

export interface ChatMessage {
  id: string;
  channel: 'global' | 'room';
  room?: string;
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export function getDefaultWsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL;
  }
  if (typeof window === 'undefined') {
    return 'ws://localhost:3001';
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.hostname}:3001`;
}

export interface MultiplayerCallbacks {
  onStatus: (status: ConnectionStatus) => void;
  onPlayers: (players: Map<string, RemotePlayer>) => void;
  onChatHistory: (messages: ChatMessage[]) => void;
  onChatMessage: (message: ChatMessage) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private players = new Map<string, RemotePlayer>();
  private callbacks: MultiplayerCallbacks;
  private lastSendAt = 0;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  connect(
    room: string,
    seed: string,
    name: string,
    x: number,
    y: number,
    facing: 'up' | 'down' | 'left' | 'right'
  ): void {
    this.disconnect();
    this.callbacks.onStatus('connecting');

    try {
      const ws = new WebSocket(getDefaultWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.callbacks.onStatus('connected');
        ws.send(
          JSON.stringify({
            type: 'join',
            room,
            seed,
            name,
            x,
            y,
            facing,
          })
        );
      };

      ws.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(String(event.data));
        } catch {
          return;
        }

        if (data.type === 'welcome') {
          this.players.clear();
          if (Array.isArray(data.players)) {
            for (const p of data.players as RemotePlayer[]) {
              this.players.set(p.id, p);
            }
          }
          this.callbacks.onPlayers(new Map(this.players));
          const history: ChatMessage[] = [
            ...(Array.isArray(data.globalChat) ? data.globalChat : []),
            ...(Array.isArray(data.roomChat) ? data.roomChat : []),
          ].sort((a, b) => a.ts - b.ts);
          this.callbacks.onChatHistory(history);
        } else if (data.type === 'player_joined' && data.player) {
          const p = data.player as RemotePlayer;
          this.players.set(p.id, p);
          this.callbacks.onPlayers(new Map(this.players));
        } else if (data.type === 'player_state' && data.player) {
          const p = data.player as RemotePlayer;
          this.players.set(p.id, p);
          this.callbacks.onPlayers(new Map(this.players));
        } else if (data.type === 'player_left' && data.id) {
          this.players.delete(String(data.id));
          this.callbacks.onPlayers(new Map(this.players));
        } else if (data.type === 'chat' && data.message) {
          this.callbacks.onChatMessage(data.message as ChatMessage);
        }
      };

      ws.onclose = () => {
        this.players.clear();
        this.callbacks.onPlayers(new Map());
        this.callbacks.onStatus('disconnected');
      };

      ws.onerror = () => {
        this.callbacks.onStatus('disconnected');
      };
    } catch {
      this.callbacks.onStatus('disconnected');
    }
  }

  sendState(
    x: number,
    y: number,
    facing: 'up' | 'down' | 'left' | 'right',
    moving: boolean,
    swimming: boolean,
    swinging: boolean
  ): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSendAt < 65) return; // ~15 updates/sec
    this.lastSendAt = now;
    this.ws.send(
      JSON.stringify({
        type: 'state',
        x,
        y,
        facing,
        moving,
        swimming,
        swinging,
      })
    );
  }

  sendChat(channel: 'global' | 'room', text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat', channel, text }));
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.players.clear();
    this.callbacks.onPlayers(new Map());
    this.callbacks.onStatus('disconnected');
  }
}
