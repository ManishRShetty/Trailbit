'use client';

import React, { useState } from 'react';
import { BattleMove, BattleState } from '@/game/multiplayer';

interface SquadBattleModalProps {
  battle: BattleState | null;
  myId: string;
  onMove: (battleId: string, move: BattleMove) => void;
  onClose: () => void;
}

export function SquadBattleModal({
  battle,
  myId,
  onMove,
  onClose,
}: SquadBattleModalProps) {
  const [submittedTurn, setSubmittedTurn] = useState<number | null>(null);
  const [showSwitch, setShowSwitch] = useState(false);

  if (!battle) return null;

  const amP1 = battle.p1.id === myId;
  const me = amP1 ? battle.p1 : battle.p2;
  const opp = amP1 ? battle.p2 : battle.p1;
  const myActive = me.squad[me.activeIdx];
  const oppActive = opp.squad[opp.activeIdx];
  const waiting = submittedTurn === battle.turn && !battle.winner;

  const send = (move: BattleMove) => {
    setSubmittedTurn(battle.turn);
    setShowSwitch(false);
    onMove(battle.id, move);
  };

  const hpPct = (hp: number, max: number) =>
    Math.max(0, Math.min(100, Math.round((hp / Math.max(1, max)) * 100)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/30 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
          <span className="text-sm font-extrabold uppercase tracking-wider text-amber-300">
            ⚔️ Squad Battle — Turn {battle.turn}
          </span>
          {battle.winner && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold hover:bg-slate-700"
            >
              Close
            </button>
          )}
        </div>

        {/* Opponent Side */}
        <div className="mb-3 rounded-xl border border-rose-500/20 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-rose-300">{opp.name}</span>
            <div className="flex gap-1">
              {opp.squad.map((u, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${
                    u.hp > 0 ? 'bg-rose-400' : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
          {oppActive && (
            <div className="mt-1.5">
              <div className="flex justify-between text-sm font-bold">
                <span>{oppActive.name}</span>
                <span className="font-mono text-xs text-slate-300">
                  {oppActive.hp}/{oppActive.maxHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${hpPct(oppActive.hp, oppActive.maxHp)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Your Side */}
        <div className="mb-3 rounded-xl border border-emerald-500/20 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-300">{me.name} (You)</span>
            <div className="flex gap-1">
              {me.squad.map((u, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${
                    u.hp > 0 ? 'bg-emerald-400' : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
          {myActive && (
            <div className="mt-1.5">
              <div className="flex justify-between text-sm font-bold">
                <span>{myActive.name}</span>
                <span className="font-mono text-xs text-slate-300">
                  {myActive.hp}/{myActive.maxHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${hpPct(myActive.hp, myActive.maxHp)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Turn Logs */}
        <div className="mb-3 max-h-24 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/80 p-2.5 text-xs text-slate-300">
          {battle.logs.map((line, idx) => (
            <div key={idx}>{line}</div>
          ))}
        </div>

        {/* Result or Move Buttons */}
        {battle.winner ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-extrabold text-amber-300">
              {battle.winner === 'Draw'
                ? 'Battle ended in a Draw!'
                : `🏆 ${battle.winner} wins the battle!`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-500"
            >
              Return to World
            </button>
          </div>
        ) : waiting ? (
          <p className="py-2 text-center text-xs font-semibold text-amber-300">
            Waiting for {opp.name}&apos;s move...
          </p>
        ) : showSwitch ? (
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              {me.squad.map((u, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={u.hp <= 0 || idx === me.activeIdx}
                  onClick={() => send({ type: 'switch', index: idx })}
                  className="rounded-lg border border-white/10 bg-slate-800 px-2.5 py-2 text-left text-xs disabled:opacity-40 hover:bg-slate-700"
                >
                  <div className="font-bold">{u.name}</div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {u.hp}/{u.maxHp} HP
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowSwitch(false)}
              className="rounded-lg bg-slate-800 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
            >
              Back
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => send({ type: 'strike' })}
              className="rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-500"
            >
              ⚔️ Strike
            </button>
            <button
              type="button"
              onClick={() => send({ type: 'heavy' })}
              className="rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white hover:bg-amber-500"
            >
              💥 Fierce Pounce
            </button>
            <button
              type="button"
              onClick={() => send({ type: 'guard' })}
              className="rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-500"
            >
              🛡️ Guard (+8 HP)
            </button>
            <button
              type="button"
              onClick={() => setShowSwitch(true)}
              className="rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              🔄 Switch
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
