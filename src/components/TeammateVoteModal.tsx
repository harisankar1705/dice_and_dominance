import React from 'react';
import { Tile, Player, Room } from '../types';
import { Users, CheckCircle2, XCircle, X, Sparkles, ThumbsUp, ThumbsDown, Clock } from 'lucide-react';
import { playClickSound } from '../utils/audio';

interface TeammateVoteModalProps {
  tile: Tile | null;
  room: Room;
  currentPlayerUid: string;
  isOpen: boolean;
  onClose: () => void;
  onCastVote: (tileNumber: number, approve: boolean) => Promise<void>;
  isVoting: boolean;
}

export const TeammateVoteModal: React.FC<TeammateVoteModalProps> = ({
  tile,
  room,
  currentPlayerUid,
  isOpen,
  onClose,
  onCastVote,
  isVoting,
}) => {
  if (!isOpen || !tile || !tile.activeVote) return null;

  const vote = tile.activeVote;
  const assignee = tile.assigneeUid ? room.players[tile.assigneeUid] : null;
  const isAssignee = tile.assigneeUid === currentPlayerUid;
  const isSoloRoom = Object.keys(room.players).length <= 1;
  const hasVoted = vote.votes[currentPlayerUid] !== undefined;
  const myVote = vote.votes[currentPlayerUid];

  // Count approvals & rejections
  let approvalCount = 0;
  let rejectionCount = 0;
  for (const v of Object.values(vote.votes)) {
    if (v) approvalCount++;
    else rejectionCount++;
  }

  const isEligibleToVote = (!isAssignee || isSoloRoom) && vote.status === 'voting';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden p-5 md:p-6 space-y-4 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 block">
                Teammate Voting
              </span>
              <h2 className="text-base font-bold text-slate-100">
                Review Tile {tile.number}: {tile.chore}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto space-y-4 flex-1 pr-1">
          {/* Photo Proof Preview */}
          <div className="rounded-2xl bg-black overflow-hidden flex items-center justify-center max-h-[260px] border border-slate-800">
            {tile.photoUrl ? (
              <img
                src={tile.photoUrl}
                alt={`Proof photo for ${tile.chore}`}
                className="w-full h-full object-contain max-h-[250px]"
              />
            ) : (
              <div className="p-8 text-center text-slate-500 text-xs font-mono">
                No photo uploaded.
              </div>
            )}
          </div>

          {/* AI Rejection Context */}
          {tile.aiVerdict && (
            <div className="p-3 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-xs space-y-1">
              <span className="font-mono text-rose-400 font-bold flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                <span>AI Referee Rejected This Photo</span>
              </span>
              <p className="text-slate-300 italic text-[11px]">
                "{tile.aiVerdict.reason}"
              </p>
            </div>
          )}

          {/* Vote Status Card */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-200">
                Teammate Approval Threshold
              </span>
              <span className="font-mono text-amber-400">
                {approvalCount} / {vote.requiredApprovals} approvals needed
              </span>
            </div>

            {/* Vote Progress Bar */}
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
              <div
                style={{
                  width: `${Math.min(100, (approvalCount / vote.requiredApprovals) * 100)}%`,
                }}
                className="h-full bg-emerald-500 transition-all duration-300"
              />
            </div>

            {/* Voting Roster */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                Teammate Votes:
              </span>
              {Object.values(room.players).map((p) => {
                if (p.uid === tile.assigneeUid && !isSoloRoom) return null;
                const v = vote.votes[p.uid];
                return (
                  <div
                    key={p.uid}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-900/60"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="text-slate-200 font-medium">{p.nickname}</span>
                    </div>

                    {v === undefined ? (
                      <span className="font-mono text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Pending</span>
                      </span>
                    ) : v ? (
                      <span className="font-mono text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Approved</span>
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-rose-400 font-bold flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        <span>Rejected</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Outcome announcement */}
          {vote.status === 'passed' && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs text-center font-bold">
              Teammate vote passed! Tile claimed and effort points awarded.
            </div>
          )}

          {vote.status === 'failed' && (
            <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs text-center font-bold">
              Teammate vote rejected. The chore must be completed properly and retaken.
            </div>
          )}
        </div>

        {/* Voting Action Buttons */}
        <div className="pt-2 border-t border-slate-800 shrink-0">
          {vote.status === 'voting' ? (
            isEligibleToVote ? (
              hasVoted ? (
                <div className="p-3 rounded-xl bg-slate-950 text-center text-xs font-mono text-slate-300 border border-slate-800">
                  You voted <strong className={myVote ? 'text-emerald-400' : 'text-rose-400'}>{myVote ? 'YES (Approve)' : 'NO (Reject)'}</strong>. Waiting for other teammates...
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isVoting}
                    onClick={() => {
                      playClickSound();
                      onCastVote(tile.number, false);
                    }}
                    className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500 text-rose-300 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <ThumbsDown className="w-4 h-4" />
                    <span>Vote NO (Reject)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isVoting}
                    onClick={() => {
                      playClickSound();
                      onCastVote(tile.number, true);
                    }}
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span>Vote YES (Approve)</span>
                  </button>
                </div>
              )
            ) : (
              <div className="p-3 rounded-xl bg-slate-950 text-center text-xs font-mono text-slate-400 border border-slate-800">
                {isAssignee
                  ? 'Your teammates are voting to review your chore proof.'
                  : 'Waiting for teammate votes...'}
              </div>
            )
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
