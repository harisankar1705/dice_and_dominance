import React, { useState } from 'react';
import { Player, Room } from '../types';
import { Crown, Flame, Trophy, RefreshCw, Scale } from 'lucide-react';
import { playClickSound } from '../utils/audio';

interface LeaderboardViewProps {
  room: Room;
  onResetDaily: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ room, onResetDaily }) => {
  const [tab, setTab] = useState<'daily' | 'weekly'>('daily');

  const playersList = Object.values(room.players);

  // Count claimed tiles per player
  const claimedCounts: Record<string, number> = {};
  for (const t of room.tiles) {
    if (t.state === 'CLAIMED' && t.ownerUid) {
      claimedCounts[t.ownerUid] = (claimedCounts[t.ownerUid] || 0) + 1;
    }
  }

  // Sort players by selected score tab
  const sortedPlayers = [...playersList].sort((a, b) => {
    if (tab === 'daily') {
      return b.dailyScore - a.dailyScore;
    }
    return b.weeklyScore - a.weeklyScore;
  });

  // Calculate Fairness Meter data (share of total effort points this week)
  const totalWeeklyPoints = playersList.reduce((acc, p) => acc + (p.weeklyScore || 0), 0);

  return (
    <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 md:p-6 shadow-xl space-y-6">
      {/* Header and Tab switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-slate-100">Territory Standings</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Weekly Bounty: <span className="text-amber-300 font-semibold">{room.settings.weeklyReward}</span>
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center p-1 bg-slate-950 rounded-xl border border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setTab('daily');
            }}
            className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              tab === 'daily'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Daily Battle
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setTab('weekly');
            }}
            className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              tab === 'weekly'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Weekly Crown
          </button>
        </div>
      </div>

      {/* Fairness Meter Section */}
      <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-amber-400" />
            <span>Fairness Meter</span>
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            {totalWeeklyPoints} Total Points Distributed
          </span>
        </div>

        {/* Multi-segmented distribution bar */}
        <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex shadow-inner">
          {totalWeeklyPoints === 0 ? (
            <div className="w-full h-full bg-slate-700/60" />
          ) : (
            playersList.map((p) => {
              const sharePct = ((p.weeklyScore || 0) / totalWeeklyPoints) * 100;
              if (sharePct === 0) return null;
              return (
                <div
                  key={p.uid}
                  title={`${p.nickname}: ${Math.round(sharePct)}% of chores`}
                  style={{ width: `${sharePct}%`, backgroundColor: p.color }}
                  className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                />
              );
            })
          )}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
          {playersList.map((p) => {
            const sharePct =
              totalWeeklyPoints > 0
                ? Math.round(((p.weeklyScore || 0) / totalWeeklyPoints) * 100)
                : 0;
            return (
              <div key={p.uid} className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shadow-sm"
                  style={{ backgroundColor: p.color }}
                />
                <span>{p.nickname}</span>
                <span className="font-mono text-slate-400">({sharePct}%)</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Players Ranking List */}
      <div className="space-y-2.5">
        {sortedPlayers.map((player, idx) => {
          const isLeader = idx === 0 && (tab === 'daily' ? player.dailyScore > 0 : player.weeklyScore > 0);
          const score = tab === 'daily' ? player.dailyScore : player.weeklyScore;
          const claimedToday = claimedCounts[player.uid] || 0;

          return (
            <div
              key={player.uid}
              className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                isLeader
                  ? 'bg-amber-500/10 border-amber-500/40 shadow-md'
                  : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Rank Badge */}
                <div className="w-7 text-center font-mono font-bold text-xs text-slate-400 flex items-center justify-center">
                  {isLeader ? (
                    <Crown className="w-5 h-5 text-amber-400 fill-amber-400/20 animate-bounce" />
                  ) : (
                    `#${idx + 1}`
                  )}
                </div>

                {/* Player Color Circle & Name */}
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full inline-block shadow-sm"
                    style={{ backgroundColor: player.color }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-100">{player.nickname}</span>
                      {isLeader && (
                        <span className="text-[10px] font-mono text-amber-300 font-semibold px-1.5 py-0.5 rounded bg-amber-500/20">
                          {tab === 'daily' ? 'DAILY DOMINATOR' : 'HOUSE RULER'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono mt-0.5">
                      <span>{claimedToday} tiles claimed today</span>
                      <span className="flex items-center gap-1 text-orange-400">
                        <Flame className="w-3 h-3" />
                        {player.streakDays}d streak
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Score Readout in Tabular Numbers */}
              <div className="text-right">
                <div className="font-mono text-base md:text-lg font-black text-amber-400 tabular-nums">
                  {score} <span className="text-xs text-slate-400 font-normal">PTS</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Utility Actions */}
      <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <span className="font-mono text-[11px]">
          Reset time: Midnight (12 AM) · Day: {room.dayKey}
        </span>
        <button
          type="button"
          onClick={onResetDaily}
          className="text-slate-400 hover:text-amber-400 transition-colors flex items-center gap-1.5 font-mono text-xs cursor-pointer"
          title="Force daily reset to simulate next day"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Simulate Daily Reset</span>
        </button>
      </div>
    </div>
  );
};
