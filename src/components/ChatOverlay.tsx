'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage, ConnectionStatus } from '@/game/multiplayer';

interface ChatOverlayProps {
  status: ConnectionStatus;
  onlineCount: number;
  messages: ChatMessage[];
  onSend: (channel: 'global' | 'room', text: string) => void;
}

export function ChatOverlay({
  status,
  onlineCount,
  messages,
  onSend,
}: ChatOverlayProps) {
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<'global' | 'room'>('global');
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const filtered = messages.filter((m) => m.channel === channel);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [filtered.length, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend(channel, text);
    setDraft('');
  };

  if (!open) {
    return (
      <div className="pointer-events-auto fixed bottom-4 left-4 z-20 hidden md:block">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs font-bold text-slate-100 backdrop-blur-md shadow-lg hover:bg-slate-800"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              status === 'connected'
                ? 'bg-emerald-400'
                : status === 'connecting'
                ? 'bg-amber-400'
                : 'bg-slate-500'
            }`}
          />
          <span>💬 Chat</span>
          {status === 'connected' && (
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
              {onlineCount + 1} online
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto fixed bottom-4 left-4 z-30 flex w-72 flex-col rounded-2xl border border-white/15 bg-slate-950/90 text-slate-100 backdrop-blur-md shadow-2xl sm:w-80">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setChannel('global')}
            className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
              channel === 'global'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Global
          </button>
          <button
            type="button"
            onClick={() => setChannel('room')}
            className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
              channel === 'room'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Room
          </button>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
        >
          ✕
        </button>
      </div>

      <div className="flex h-44 flex-col gap-1.5 overflow-y-auto px-3 py-2 text-xs">
        {status !== 'connected' && (
          <p className="text-[11px] text-slate-400">
            Offline — start WebSocket server with <code className="text-slate-200">npm run dev:all</code> for live multiplayer &amp; chat.
          </p>
        )}
        {filtered.length === 0 && status === 'connected' && (
          <p className="text-[11px] text-slate-500">
            No {channel} messages yet. Say hello!
          </p>
        )}
        {filtered.map((m) => (
          <div key={m.id} className="leading-snug break-words">
            <span className="font-bold text-indigo-300">{m.senderName}: </span>
            <span className="text-slate-200">{m.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 border-t border-white/10 p-2"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            status === 'connected'
              ? `Message ${channel}...`
              : 'Chat offline...'
          }
          disabled={status !== 'connected'}
          className="flex-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={status !== 'connected'}
          className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
