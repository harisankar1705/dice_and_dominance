import React from 'react';
import { Tile, Player } from '../types';
import { X, CheckCircle2, Sparkles } from 'lucide-react';

interface PhotoPreviewModalProps {
  tile: Tile | null;
  players: Record<string, Player>;
  isOpen: boolean;
  onClose: () => void;
}

export const PhotoPreviewModal: React.FC<PhotoPreviewModalProps> = ({
  tile,
  players,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !tile) return null;

  const owner = tile.ownerUid ? players[tile.ownerUid] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-amber-400 font-bold">
                TILE {tile.number} VERIFIED PROOF
              </span>
              {owner && (
                <span className="text-xs text-slate-300 font-medium">
                  · Completed by {owner.nickname}
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-slate-100">{tile.chore}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Photo View */}
        <div className="rounded-2xl bg-black overflow-hidden flex items-center justify-center max-h-[420px]">
          {tile.photoUrl ? (
            <img
              src={tile.photoUrl}
              alt={`Proof for ${tile.chore}`}
              className="w-full h-full object-contain max-h-[400px]"
            />
          ) : (
            <div className="p-8 text-center text-slate-500 font-mono text-xs">
              No photo available for this tile.
            </div>
          )}
        </div>

        {/* Referee verdict citation */}
        {tile.aiVerdict && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>AI Referee Approval ({(tile.aiVerdict.confidence * 100).toFixed(0)}% Confidence)</span>
            </div>
            <p className="text-slate-300 italic">"{tile.aiVerdict.reason}"</p>
          </div>
        )}
      </div>
    </div>
  );
};
