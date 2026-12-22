export interface RemotePlayer {
  id: string;
  name: string;
  registered?: boolean;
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

export interface AuthResult {
  ok: boolean;
  username?: string;
  registered?: boolean;
  requiresPassword?: boolean;
  error?: string;
}

export interface BattleUnit {
  kind: string;
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
}

export interface BattleFighter {
  id: string;
  name: string;
  activeIdx: number;
  squad: BattleUnit[];
}

export interface BattleState {
  id: string;
  turn: number;
  p1: BattleFighter;
  p2: BattleFighter;
  logs: string[];
  winner: string | null;
}

export interface BattleInvite {
  battleId: string;
  fromId: string;
  fromName: string;
}

export type BattleMove =
  | { type: 'strike' }
  | { type: 'heavy' }
  | { type: 'guard' }
  | { type: 'switch'; index: number };

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export function isNativeAppPlatform(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (w.__TAURI_INTERNALS__ || w.__TAURI__) return true;
  if (w.Capacitor?.isNativePlatform?.()) return true;
  return false;
}

export function getDefaultWsUrl(overrideUrl?: string): string {
  if (overrideUrl && overrideUrl.trim()) {
    return overrideUrl.trim();
  }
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
  onWelcome?: (info: { id: string; name: string; registered: boolean }) => void;
  onPlayers: (players: Map<string, RemotePlayer>) => void;
  onChatHistory: (messages: ChatMessage[]) => void;
  onChatMessage: (message: ChatMessage) => void;
  onAuthResult?: (res: AuthResult) => void;
  onBattleInvite?: (invite: BattleInvite) => void;
  onBattleUpdate?: (battle: BattleState) => void;
  onBattleDeclined?: (byName: string) => void;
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
    facing: 'up' | 'down' | 'left' | 'right',
    wsUrlOverride?: string
  ): void {
    this.disconnect();
    this.callbacks.onStatus('connecting');

    try {
      const ws = new WebSocket(getDefaultWsUrl(wsUrlOverride));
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
          this.callbacks.onWelcome?.({
            id: String(data.id),
            name: String(data.name || 'Explorer'),
            registered: Boolean(data.registered),
          });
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
        } else if (data.type === 'auth_result') {
          this.callbacks.onAuthResult?.(data as AuthResult);
        } else if (data.type === 'battle_invite') {
          this.callbacks.onBattleInvite?.({
            battleId: String(data.battleId),
            fromId: String(data.fromId),
            fromName: String(data.fromName),
          });
        } else if (data.type === 'battle_update' && data.battle) {
          this.callbacks.onBattleUpdate?.(data.battle as BattleState);
        } else if (data.type === 'battle_declined') {
          this.callbacks.onBattleDeclined?.(String(data.byName || 'Player'));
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

  private sendRaw(payload: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  registerProfile(username: string, password: string): void {
    this.sendRaw({ type: 'register', username, password });
  }

  loginProfile(username: string, password: string): void {
    this.sendRaw({ type: 'login', username, password });
  }

  setGuestName(username: string): void {
    this.sendRaw({ type: 'set_guest_name', username });
  }

  sendChallenge(targetId: string, squad: BattleUnit[]): void {
    this.sendRaw({ type: 'challenge', targetId, squad });
  }

  respondChallenge(battleId: string, accept: boolean, squad: BattleUnit[]): void {
    this.sendRaw({ type: 'challenge_response', battleId, accept, squad });
  }

  sendBattleMove(battleId: string, move: BattleMove): void {
    this.sendRaw({ type: 'battle_move', battleId, move });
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
    if (now - this.lastSendAt < 65) return;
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
    this.sendRaw({ type: 'chat', channel, text });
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
