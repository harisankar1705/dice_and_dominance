import React from 'react';
import { X, BookOpen, Dices, ShieldAlert, Sparkles, Scale, Trophy } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-xl rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-slate-800 bg-slate-900 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-slate-100">Official Rules &amp; Scoring</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rules Content */}
        <div className="p-5 md:p-6 overflow-y-auto space-y-5 text-xs text-slate-300 leading-relaxed">
          {/* Motto */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
            <span className="font-mono text-xs uppercase tracking-widest text-amber-400 font-bold block mb-0.5">
              Theme: Turn a chore into a game
            </span>
            <p className="text-sm font-black text-slate-100">
              "Roll it. Do it. Own it."
            </p>
          </div>

          {/* Section 1: The Die & Territory */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Dices className="w-4 h-4 text-amber-400" />
              <span>1. Smart Dice Roll &amp; Territory Map</span>
            </div>
            <p className="text-slate-400">
              The map features 6 tiles corresponding to die faces 1 to 6. On your turn, roll the die. The smart roll algorithm randomly picks from open tiles that you haven't held yet today, guaranteeing fair rotation so nobody gets stuck with the same task repeatedly.
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-400 pl-1">
              <li><strong className="text-slate-200">No repeats:</strong> You cannot roll a chore you've already had today.</li>
              <li><strong className="text-slate-200">One active chore:</strong> You can only hold one unfinished chore at a time to prevent hoarding.</li>
            </ul>
          </div>

          {/* Section 2: Scoring */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>2. Scoring System</span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                <span>Low Effort Chore</span>
                <span className="text-emerald-400 font-bold">+10 PTS</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                <span>Medium Effort Chore</span>
                <span className="text-amber-400 font-bold">+15 PTS</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                <span>High Effort Chore</span>
                <span className="text-rose-400 font-bold">+20 PTS</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                <span>Speed Bonus (&lt;50% time)</span>
                <span className="text-amber-400 font-bold">+5 PTS</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                <span>Successful Steal</span>
                <span className="text-red-400 font-bold">+50% BONUS</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                <span>Original Assignee Penalty</span>
                <span className="text-rose-400 font-bold">-5 PTS</span>
              </div>
            </div>
          </div>

          {/* Section 3: AI Referee */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>3. Gemini AI Referee Verification</span>
            </div>
            <p className="text-slate-400">
              Complete your chore in real life, then take a photo proof using the in-app camera. Gemini inspects the photo against strict completion criteria (e.g. clean sink, emptied bin, folded clothes). If approved with &ge; 70% confidence, the tile is painted in your color and effort points are credited!
            </p>
          </div>

          {/* Section 4: Deadlines & Stealing */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <span>4. Deadlines &amp; Stealing Mechanics</span>
            </div>
            <p className="text-slate-400">
              Each assigned tile has a deadline (configurable in settings). If you miss the deadline, the tile begins flashing red and becomes <strong className="text-red-400">STEALABLE</strong>. Any eligible housemate can snatch it, penalizing you -5 points and winning +50% bonus points upon completion.
            </p>
          </div>

          {/* Section 5: Daily Reset & Fairness */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Scale className="w-4 h-4 text-amber-400" />
              <span>5. Daily Reset &amp; Fairness Meter</span>
            </div>
            <p className="text-slate-400">
              Tiles reset at midnight. The player who owns the most tiles becomes the <strong className="text-amber-300">Daily Dominator</strong> (+10 bonus pts). The Fairness Meter visibly tracks chore equity across housemates, keeping the game balanced throughout the week.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 text-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md cursor-pointer"
          >
            Got It, Back to Battle
          </button>
        </div>
      </div>
    </div>
  );
};
