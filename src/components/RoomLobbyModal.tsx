import React, { useState } from 'react';
import { Room, Player } from '../types';
import { Copy, Check, Users, UserPlus, X, Share2, Sparkles } from 'lucide-react';
import { playClickSound } from '../utils/audio';

interface RoomLobbyModalProps {
  room: Room;
  currentPlayerUid: string;
  isOpen: boolean;
  onClose: () => void;
  onSelectPlayer: (uid: string) => void;
  onAddPlayer: (nickname: string) => Promise<void>;
}

export const RoomLobbyModal: React.FC<RoomLobbyModalProps> = ({
  room,
  currentPlayerUid,
  isOpen,
  onClose,
  onSelectPlayer,
  onAddPlayer,
}) => {
  const [copied, setCopied] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    playClickSound();
    navigator.clipboard.writeText(room.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateNewPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    setIsAdding(true);
    try {
      await onAddPlayer(newPlayerName.trim());
      setNewPlayerName('');
    } catch (err: any) {
      alert('Failed to add player: ' + err.message);
    } finally {
      setIsAdding(false);
    }
  };

  const playersList = Object.values(room.players);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">Household Room &amp; Housemates</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Big Room Code Box */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-500/30 text-center space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
            6-Character Room Code
          </span>
          <div className="flex items-center justify-center gap-3">
            <span className="font-mono text-3xl md:text-4xl font-black text-amber-400 tracking-wider">
              {room.roomCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all flex items-center gap-1.5 text-xs font-mono cursor-pointer"
              title="Copy room code"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-amber-400" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Share this code with housemates to join this room from any phone or browser tab.
          </p>
        </div>

        {/* Players Roster */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>HOUSEMATES IN ROOM ({playersList.length})</span>
            <span>TAP TO SWITCH ACTIVE PLAYER</span>
          </div>

          <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
            {playersList.map((player) => {
              const isCurrent = player.uid === currentPlayerUid;
              return (
                <button
                  key={player.uid}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onSelectPlayer(player.uid);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-amber-500/15 border-amber-500/50 shadow-sm'
                      : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full inline-block shadow-sm"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="text-xs font-bold text-slate-200">{player.nickname}</span>
                    {player.uid === room.hostUid && (
                      <span className="text-[10px] font-mono text-slate-400 uppercase">[Host]</span>
                    )}
                  </div>

                  {isCurrent ? (
                    <span className="text-[11px] font-mono text-amber-400 font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Controlling</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-slate-400">Switch here</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Housemate for local testing */}
        <form onSubmit={handleCreateNewPlayer} className="pt-2 border-t border-slate-800 space-y-2">
          <span className="text-xs text-slate-300 font-medium block">
            Add Another Player to this Room:
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="e.g. Alex, Mom, Roommate 2"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={isAdding || !newPlayerName.trim()}
              className="py-2 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
