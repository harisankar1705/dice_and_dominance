import React from 'react';
import { GameEvent, Player } from '../types';
import { Dices, CheckCircle2, ShieldAlert, XCircle, RotateCcw, UserPlus, FastForward } from 'lucide-react';

interface ActivityFeedProps {
  events: GameEvent[];
  players: Record<string, Player>;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ events, players }) => {
  const getEventIcon = (type: string) => {
    switch (type) {
      case 'roll':
        return <Dices className="w-4 h-4 text-amber-400" />;
      case 'claim':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'steal':
        return <ShieldAlert className="w-4 h-4 text-red-400" />;
      case 'reject':
        return <XCircle className="w-4 h-4 text-rose-400" />;
      case 'reset':
        return <RotateCcw className="w-4 h-4 text-blue-400" />;
      case 'pass':
        return <FastForward className="w-4 h-4 text-slate-400" />;
      default:
        return <UserPlus className="w-4 h-4 text-purple-400" />;
    }
  };

  const formatTime = (ts: number) => {
    const elapsed = Date.now() - ts;
    const mins = Math.floor(elapsed / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    return `${hours}h ago`;
  };

  return (
    <div className="rounded-3xl bg-slate-900 border border-slate-800 p-4 md:p-5 shadow-xl space-y-3.5">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">
          Live Territory Feed
        </h3>
        <span className="text-[11px] font-mono text-slate-400">
          {events.length} records
        </span>
      </div>

      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
        {events.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4 font-mono">
            No battle events yet. Roll the die to start!
          </p>
        ) : (
          events.slice(0, 25).map((evt) => {
            const player = evt.uid ? players[evt.uid] : null;

            return (
              <div
                key={evt.id}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/60 text-xs"
              >
                <div className="mt-0.5 shrink-0">{getEventIcon(evt.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200 truncate">
                      {evt.nickname || player?.nickname || 'Household'}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {formatTime(evt.at)}
                    </span>
                  </div>

                  <p className="text-slate-400 text-[11px] mt-0.5 leading-tight">
                    {evt.type === 'roll' && (
                      <>
                        Rolled <span className="text-amber-400 font-bold">Tile {evt.tile}</span> ({evt.chore})
                      </>
                    )}
                    {evt.type === 'claim' && (
                      <>
                        Claimed <span className="text-emerald-400 font-bold">Tile {evt.tile}</span> ({evt.chore}){' '}
                        <span className="font-mono text-emerald-400 font-bold">+{evt.points} PTS</span>
                        {evt.speedBonus && <span className="text-amber-400 ml-1">⚡Speed bonus</span>}
                        {evt.stealBonus && <span className="text-red-400 ml-1">🔥Steal bonus</span>}
                      </>
                    )}
                    {evt.type === 'steal' && (
                      <>
                        Stole <span className="text-red-400 font-bold">Tile {evt.tile}</span> ({evt.chore})!
                      </>
                    )}
                    {evt.type === 'reject' && (
                      <>
                        Photo rejected for Tile {evt.tile}: <span className="italic">{evt.reason}</span>
                      </>
                    )}
                    {evt.type === 'reset' && (
                      <span className="text-blue-400 font-medium">{evt.reason || 'Daily board reset'}</span>
                    )}
                    {evt.type === 'pass' && (
                      <span className="text-slate-400 italic">{evt.reason || 'Turn passed'}</span>
                    )}
                    {evt.type === 'join' && (
                      <span className="text-purple-400">Joined the household room</span>
                    )}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
