import React, { useEffect } from 'react';
import { Tile, AIVerdict } from '../types';
import confetti from 'canvas-confetti';
import { Sparkles, Award, Zap, ShieldAlert, ArrowRight, RotateCcw, Users } from 'lucide-react';
import { playClaimVictorySound, playRejectBuzzerSound } from '../utils/audio';

interface VerdictModalProps {
  tile: Tile | null;
  verdict: AIVerdict | null;
  isApproved: boolean;
  isOpen: boolean;
  onClose: () => void;
  onRetry: () => void;
  onStartVote: () => void;
}

export const VerdictModal: React.FC<VerdictModalProps> = ({
  tile,
  verdict,
  isApproved,
  isOpen,
  onClose,
  onRetry,
  onStartVote,
}) => {
  useEffect(() => {
    if (!isOpen || !verdict) return;

    if (isApproved) {
      playClaimVictorySound();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F59E0B', '#10B981', '#3B82F6', '#EF4444'],
      });
    } else {
      playRejectBuzzerSound();
    }
  }, [isOpen, isApproved, verdict]);

  if (!isOpen || !tile || !verdict) return null;

  const basePoints = tile.effort === 'high' ? 20 : tile.effort === 'medium' ? 15 : 10;
  const isSpeedBonus =
    tile.assignedAt && tile.deadline
      ? Date.now() - tile.assignedAt <= (tile.deadline - tile.assignedAt) / 2
      : false;
  const confidencePct = Math.round((verdict.confidence || 0) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Mascot Avatar */}
        <div className="relative mx-auto w-24 h-24 rounded-full overflow-hidden ring-4 ring-slate-800 shadow-xl">
          <img
            src="/src/assets/images/ai_referee_mascot_1797243688829.jpg"
            alt="AI Referee Gemini"
            className="w-full h-full object-cover"
          />
          <div
            className={`absolute bottom-0 inset-x-0 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white ${
              isApproved ? 'bg-emerald-600' : 'bg-rose-600'
            }`}
          >
            {isApproved ? 'Approved' : 'Rejected'}
          </div>
        </div>

        {/* Verdict Title */}
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold tracking-wider text-amber-400 uppercase mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Referee Verdict</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-slate-100">
            {isApproved ? 'Tile Territory Claimed!' : 'Chore Needs More Work'}
          </h2>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            Confidence: <span className="text-slate-200 font-semibold">{confidencePct}%</span> · Tile {tile.number} ({tile.chore})
          </p>
        </div>

        {/* Referee Reason Quote */}
        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 text-slate-200 text-sm italic font-medium leading-relaxed">
          "{verdict.reason}"
        </div>

        {/* Points Breakdown if Approved */}
        {isApproved && (
          <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-2 text-left">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-medium">
                <Award className="w-3.5 h-3.5 text-emerald-400" />
                <span>Base Effort Points ({tile.effort})</span>
              </span>
              <span className="font-mono font-bold text-emerald-400">+{basePoints}</span>
            </div>

            {isSpeedBonus && (
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-medium text-amber-300">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Speed Bonus (&lt; 50% deadline)</span>
                </span>
                <span className="font-mono font-bold text-amber-400">+5</span>
              </div>
            )}

            {tile.isSteal && (
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-medium text-amber-300">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  <span>Steal Bonus (+50%)</span>
                </span>
                <span className="font-mono font-bold text-amber-400">
                  +{Math.round(basePoints * 0.5)}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-emerald-500/30 flex items-center justify-between font-mono font-bold text-sm text-emerald-400">
              <span>Total Points Awarded:</span>
              <span>
                +
                {basePoints +
                  (isSpeedBonus ? 5 : 0) +
                  (tile.isSteal ? Math.round(basePoints * 0.5) : 0)}{' '}
                PTS
              </span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          {isApproved ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-black transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue Domination</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onRetry}
                className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake Photo</span>
              </button>

              <button
                type="button"
                onClick={onStartVote}
                className="py-3 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Call your teammates to review and vote on this chore proof"
              >
                <Users className="w-4 h-4 text-amber-400" />
                <span>Teammate Vote</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
