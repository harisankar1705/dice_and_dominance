import React, { useState } from 'react';
import { Dices, Users, ArrowRight, Sparkles, Sliders } from 'lucide-react';
import { EffortLevel } from '../types';
import { playClickSound } from '../utils/audio';

interface HomeJoinScreenProps {
  onCreateRoom: (
    nickname: string,
    color: string,
    customChores?: { chore: string; effort: EffortLevel }[]
  ) => Promise<void>;
  onJoinRoom: (roomCode: string, nickname: string, color?: string) => Promise<void>;
  isLoading: boolean;
}

const PALETTE = [
  { name: 'Red', hex: '#E53935' },
  { name: 'Blue', hex: '#1E88E5' },
  { name: 'Green', hex: '#43A047' },
  { name: 'Yellow', hex: '#FDD835' },
  { name: 'Purple', hex: '#8E24AA' },
  { name: 'Orange', hex: '#FB8C00' },
];

export const HomeJoinScreen: React.FC<HomeJoinScreenProps> = ({
  onCreateRoom,
  onJoinRoom,
  isLoading,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [nickname, setNickname] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [selectedColor, setSelectedColor] = useState(PALETTE[0].hex);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!nickname.trim()) {
      setError('Please enter a nickname or name.');
      return;
    }

    try {
      if (mode === 'create') {
        await onCreateRoom(nickname.trim(), selectedColor);
      } else {
        if (!roomCode.trim() || roomCode.trim().length < 4) {
          setError('Please enter a valid 6-character room code.');
          return;
        }
        await onJoinRoom(roomCode.trim().toUpperCase(), nickname.trim(), selectedColor);
      }
    } catch (err: any) {
      setError(err.message || 'Action failed');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-slate-950 overflow-hidden">
      {/* Background Hero Art with Measured Scrim */}
      <div className="absolute inset-0 z-0">
        <img
          src="/src/assets/images/game_hero_backdrop_1797243689211.jpg"
          alt="Dice and Dominate Board Game Atmosphere"
          className="w-full h-full object-cover opacity-35 filter brightness-75 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-950/70" />
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Bespoke Header Lockup */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs font-semibold">
            <Dices className="w-4 h-4 text-amber-400 animate-spin" />
            <span>Theme: Turn a chore into a game</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-100 tracking-tight leading-none">
            DICE &amp; DOMINATE
          </h1>

          <p className="text-sm font-semibold text-amber-400/90 font-mono tracking-wide">
            ROLL IT. DO IT. OWN IT.
          </p>

          <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
            Turn household chores into a live 6-tile territory battle verified by AI referee.
          </p>
        </div>

        {/* Action Card */}
        <div className="rounded-3xl bg-slate-900/90 backdrop-blur-md border border-slate-800 p-6 shadow-2xl space-y-5">
          {/* Mode Switcher Tabs */}
          <div className="flex items-center p-1 bg-slate-950 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setMode('create');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'create'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Household
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setMode('join');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'join'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Join with Code
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'join' && (
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase mb-1.5">
                  6-Character Room Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="e.g. DOM482"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 font-mono text-center tracking-widest text-lg font-black uppercase focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-mono font-bold text-slate-300 uppercase mb-1.5">
                Your Nickname
              </label>
              <input
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Alex, Mom, Roommate 1"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 text-sm focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            {/* Territory Color Selector */}
            <div>
              <label className="block text-xs font-mono font-bold text-slate-300 uppercase mb-2">
                Choose Territory Color
              </label>
              <div className="flex items-center justify-between gap-2">
                {PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSelectedColor(c.hex);
                    }}
                    className={`w-9 h-9 rounded-full transition-transform cursor-pointer relative shadow-md ${
                      selectedColor === c.hex
                        ? 'scale-110 ring-4 ring-white/50'
                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs font-mono text-rose-400 bg-rose-950/40 p-2.5 rounded-xl border border-rose-500/30 text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:brightness-110 text-slate-950 text-sm font-black transition-all shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Entering Territory Battle...</span>
              ) : (
                <>
                  <span>{mode === 'create' ? 'Start Battle Room' : 'Join Room Battle'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Quiet footer */}
        <p className="text-[11px] text-center text-slate-500 font-mono">
          AI referee verification via Gemini · Live synchronized territory map
        </p>
      </div>
    </div>
  );
};
