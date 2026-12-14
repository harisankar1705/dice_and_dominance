import React, { useEffect, useState } from 'react';
import { Tile, Player } from '../types';
import { Camera, ShieldAlert, Sparkles, CheckCircle2, Clock, Eye, AlertTriangle } from 'lucide-react';

interface TerritoryTileProps {
  tile: Tile;
  players: Record<string, Player>;
  currentPlayerUid: string;
  onOpenProofModal: (tile: Tile) => void;
  onStealTile: (tile: Tile) => void;
  onOverrideTile: (tile: Tile) => void;
  onViewPhoto: (tile: Tile) => void;
}

export const TerritoryTile: React.FC<TerritoryTileProps> = ({
  tile,
  players,
  currentPlayerUid,
  onOpenProofModal,
  onStealTile,
  onOverrideTile,
  onViewPhoto,
}) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isExpired, setIsExpired] = useState<boolean>(false);

  // Live countdown timer for ASSIGNED tiles
  useEffect(() => {
    if (tile.state !== 'ASSIGNED' || !tile.deadline) {
      setTimeLeft('');
      setIsExpired(false);
      return;
    }

    const updateTimer = () => {
      const remainingMs = tile.deadline! - Date.now();
      if (remainingMs <= 0) {
        setTimeLeft('00:00');
        setIsExpired(true);
      } else {
        const totalSecs = Math.floor(remainingMs / 1000);
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        setTimeLeft(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
        setIsExpired(false);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [tile.state, tile.deadline]);

  const assignee = tile.assigneeUid ? players[tile.assigneeUid] : null;
  const owner = tile.ownerUid ? players[tile.ownerUid] : null;
  const isAssignedToMe = tile.assigneeUid === currentPlayerUid;
  const isStealable = tile.state === 'STEALABLE' || (tile.state === 'ASSIGNED' && isExpired);

  const effortPoints = tile.effort === 'high' ? 20 : tile.effort === 'medium' ? 15 : 10;

  // Mini dice pip visual
  const renderMiniDie = (num: number) => (
    <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700/80 flex items-center justify-center font-mono font-bold text-sm text-amber-300 shadow-sm">
      {num}
    </div>
  );

  return (
    <div
      className={`relative flex flex-col justify-between rounded-2xl p-4 md:p-5 transition-all duration-300 min-h-[190px] md:min-h-[220px] ${
        tile.state === 'OPEN'
          ? 'bg-slate-900/90 border border-slate-800/80 hover:border-slate-700 shadow-lg'
          : tile.state === 'ASSIGNED'
          ? 'bg-slate-900/95 shadow-xl ring-2'
          : tile.state === 'PENDING_REVIEW'
          ? 'bg-slate-900/95 border-2 border-amber-400 shadow-xl shadow-amber-500/10 animate-pulse'
          : tile.state === 'CLAIMED'
          ? 'bg-slate-900/95 shadow-xl border-2'
          : 'bg-red-950/40 border-2 border-red-500 shadow-2xl shadow-red-500/20 animate-pulse'
      }`}
      style={{
        borderColor:
          tile.state === 'CLAIMED'
            ? owner?.color || '#10B981'
            : tile.state === 'ASSIGNED'
            ? assignee?.color || '#3B82F6'
            : undefined,
        boxShadow:
          tile.state === 'CLAIMED' && owner
            ? `0 10px 25px -5px ${owner.color}33`
            : tile.state === 'ASSIGNED' && assignee
            ? `0 10px 25px -5px ${assignee.color}33`
            : undefined,
      }}
    >
      {/* Background owner territory tint for claimed tiles */}
      {tile.state === 'CLAIMED' && owner && (
        <div
          className="absolute inset-0 rounded-2xl opacity-15 pointer-events-none transition-opacity duration-300"
          style={{ backgroundColor: owner.color }}
        />
      )}

      {/* Top Header: Die Number, Chore Name, Effort points */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            {renderMiniDie(tile.number)}
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Tile {tile.number}
            </span>
          </div>

          {/* Effort Badge - 0-pill unboxed text with point value */}
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span
              className={`font-semibold ${
                tile.effort === 'high'
                  ? 'text-rose-400'
                  : tile.effort === 'medium'
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              +{effortPoints} PTS
            </span>
            <span className="text-slate-500 capitalize">· {tile.effort}</span>
          </div>
        </div>

        {/* Chore Name */}
        <h3 className="text-base md:text-lg font-bold text-slate-100 tracking-tight leading-snug">
          {tile.chore}
        </h3>
      </div>

      {/* State Specific Body */}
      <div className="my-3">
        {tile.state === 'OPEN' && (
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-slate-600" />
            <span>Open Territory · Ready for roll</span>
          </div>
        )}

        {tile.state === 'ASSIGNED' && assignee && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shadow-sm"
                  style={{ backgroundColor: assignee.color }}
                />
                {isAssignedToMe ? 'Assigned to you' : assignee.nickname}
                {tile.isSteal && (
                  <span className="text-[10px] font-mono text-amber-400 font-bold ml-1">
                    [STOLEN +50%]
                  </span>
                )}
              </span>

              {timeLeft && (
                <span
                  className={`font-mono text-xs flex items-center gap-1 tabular-nums ${
                    isExpired ? 'text-rose-400 font-bold animate-bounce' : 'text-slate-300'
                  }`}
                >
                  <Clock className="w-3 h-3 text-slate-400" />
                  {timeLeft}
                </span>
              )}
            </div>

            {tile.rejectCount > 0 && (
              <p className="text-[11px] text-amber-400/90 font-mono flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                <span>Retry #{tile.rejectCount} · Previous photo rejected</span>
              </p>
            )}
          </div>
        )}

        {tile.state === 'PENDING_REVIEW' && (
          <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
            <span>Gemini AI referee verifying proof...</span>
          </div>
        )}

        {tile.state === 'CLAIMED' && owner && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Claimed by {owner.nickname}</span>
              </span>
              {tile.photoUrl && (
                <button
                  type="button"
                  onClick={() => onViewPhoto(tile)}
                  className="text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 text-[11px]"
                >
                  <Eye className="w-3 h-3" />
                  <span>View Proof</span>
                </button>
              )}
            </div>
            {tile.aiVerdict?.reason && (
              <p className="text-[11px] text-slate-400 italic line-clamp-1">
                "{tile.aiVerdict.reason}"
              </p>
            )}
          </div>
        )}

        {isStealable && (
          <div className="p-2 rounded-lg bg-red-900/30 border border-red-500/50 flex items-center gap-2 text-xs text-red-300 font-medium">
            <ShieldAlert className="w-4 h-4 text-red-400 animate-pulse shrink-0" />
            <div className="leading-tight">
              <span className="font-bold">DEADLINE EXPIRED!</span>
              <span className="block text-[11px] text-red-400">
                Any housemate can steal for +50% bonus points
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Strip */}
      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
        {tile.state === 'ASSIGNED' && isAssignedToMe && (
          <button
            type="button"
            onClick={() => onOpenProofModal(tile)}
            className="w-full py-2 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 text-xs font-bold transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Take Proof Photo</span>
          </button>
        )}

        {isStealable && !isAssignedToMe && (
          <button
            type="button"
            onClick={() => onStealTile(tile)}
            className="w-full py-2 px-3.5 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white text-xs font-bold transition-all shadow-md shadow-red-600/30 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Steal Chore (+50% Bonus)</span>
          </button>
        )}

        {tile.rejectCount >= 3 && tile.state === 'ASSIGNED' && (
          <button
            type="button"
            onClick={() => onOverrideTile(tile)}
            className="text-[11px] text-amber-400 hover:text-amber-300 underline font-mono cursor-pointer"
          >
            House Vote Override
          </button>
        )}

        {tile.state === 'OPEN' && (
          <span className="text-[11px] font-mono text-slate-500">Roll die to claim</span>
        )}

        {tile.state === 'CLAIMED' && (
          <span className="text-[11px] font-mono text-emerald-400/90">
            Territory Secured
          </span>
        )}
      </div>
    </div>
  );
};
