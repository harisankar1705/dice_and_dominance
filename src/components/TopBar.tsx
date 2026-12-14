import React from 'react';
import { Volume2, VolumeX, Users, Sliders, Dices } from 'lucide-react';
import { isSoundMuted, setSoundMuted, playClickSound } from '../utils/audio';
import { Player } from '../types';

interface TopBarProps {
  roomCode?: string;
  currentPlayer?: Player | null;
  onOpenLobby: () => void;
  onOpenChores: () => void;
  onOpenRules: () => void;
  onRollClick: () => void;
  isRolling: boolean;
  canRoll: boolean;
  soundMuted: boolean;
  onToggleSound: (muted: boolean) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  roomCode,
  currentPlayer,
  onOpenLobby,
  onOpenChores,
  onOpenRules,
  onRollClick,
  isRolling,
  canRoll,
  soundMuted,
  onToggleSound,
}) => {
  return (
    <header className="flex items-center justify-between gap-4 md:gap-8 px-4 md:px-8 py-3.5 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 shrink-0">
      {/* Zone 1: Brand Wordmark (one line, no pill badges) */}
      <div className="flex items-center gap-3 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            window.location.reload();
          }}
          className="text-base md:text-lg font-black tracking-tight text-slate-100 hover:text-amber-400 transition-colors whitespace-nowrap flex items-center gap-2"
        >
          <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 font-mono font-black text-xs flex items-center justify-center shadow-md">
            D
          </span>
          <span className="uppercase">Dice &amp; Dominate</span>
        </a>

        {roomCode && (
          <button
            type="button"
            onClick={onOpenLobby}
            className="hidden sm:inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-mono border border-slate-800 transition-colors cursor-pointer"
            title="Room Code"
          >
            <span className="text-slate-500">ROOM:</span>
            <span className="text-amber-400 font-bold">{roomCode}</span>
          </button>
        )}
      </div>

      {/* Zone 2: Navigation Links (1-2 words, single line) */}
      <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-400">
        <button
          type="button"
          onClick={onOpenLobby}
          className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Housemates</span>
        </button>

        <button
          type="button"
          onClick={onOpenChores}
          className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Chore Dataset</span>
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Official Rules</span>
        </button>

        {/* Audio Mute Switch */}
        <button
          type="button"
          onClick={() => {
            const next = !soundMuted;
            setSoundMuted(next);
            onToggleSound(next);
          }}
          className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          title={soundMuted ? 'Unmute Sound FX' : 'Mute Sound FX'}
        >
          {soundMuted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
        </button>
      </nav>

      {/* Zone 3: 1 Primary Action */}
      <div className="flex items-center gap-2.5 shrink-0">
        {currentPlayer && (
          <button
            type="button"
            onClick={onOpenLobby}
            className="flex items-center gap-2 py-1.5 px-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
            title="Active Player"
          >
            <span
              className="w-3 h-3 rounded-full shadow-sm"
              style={{ backgroundColor: currentPlayer.color }}
            />
            <span className="text-xs font-bold text-slate-200 truncate max-w-[100px]">
              {currentPlayer.nickname}
            </span>
          </button>
        )}

        {canRoll && (
          <button
            type="button"
            onClick={onRollClick}
            disabled={isRolling}
            className="py-2 px-3.5 md:px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-extrabold transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
            <span>{isRolling ? 'Rolling...' : 'Roll Die'}</span>
          </button>
        )}
      </div>
    </header>
  );
};
