import React, { useEffect, useState, useRef } from 'react';
import { Room, Tile, AIVerdict, EffortLevel, RoomSettings } from './types';
import * as api from './api';
import { TopBar } from './components/TopBar';
import { TerritoryTile } from './components/TerritoryTile';
import { DiceDie } from './components/DiceDie';
import { CameraProofModal } from './components/CameraProofModal';
import { VerdictModal } from './components/VerdictModal';
import { PhotoPreviewModal } from './components/PhotoPreviewModal';
import { LeaderboardView } from './components/LeaderboardView';
import { ActivityFeed } from './components/ActivityFeed';
import { ChoreDataManagerModal } from './components/ChoreDataManagerModal';
import { RoomLobbyModal } from './components/RoomLobbyModal';
import { RulesModal } from './components/RulesModal';
import { HomeJoinScreen } from './components/HomeJoinScreen';
import {
  playDiceRollSound,
  playDiceLandSound,
  playStealAlarmSound,
  playClickSound,
  isSoundMuted,
} from './utils/audio';
import { Dices, AlertCircle, Sparkles, Trophy, ArrowRight, Clock } from 'lucide-react';

export default function App() {
  const [room, setRoom] = useState<Room | null>(null);
  const [playerUid, setPlayerUid] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Dice roll state
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [displayDiceValue, setDisplayDiceValue] = useState<number>(1);
  const rollIntervalRef = useRef<any>(null);

  // Modals state
  const [activeProofTile, setActiveProofTile] = useState<Tile | null>(null);
  const [isSubmittingProof, setIsSubmittingProof] = useState<boolean>(false);

  const [verdictModalData, setVerdictModalData] = useState<{
    tile: Tile;
    verdict: AIVerdict;
    isApproved: boolean;
  } | null>(null);

  const [viewPhotoTile, setViewPhotoTile] = useState<Tile | null>(null);
  const [isLobbyOpen, setIsLobbyOpen] = useState<boolean>(false);
  const [isChoresManagerOpen, setIsChoresManagerOpen] = useState<boolean>(false);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);

  const [soundMuted, setSoundMutedState] = useState<boolean>(isSoundMuted());
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Restore room session on load
  useEffect(() => {
    const savedRoomCode = localStorage.getItem('dnd_room_code');
    const savedUid = localStorage.getItem('dnd_player_uid');

    if (savedRoomCode && savedUid) {
      api
        .fetchRoom(savedRoomCode)
        .then((fetchedRoom) => {
          setRoom(fetchedRoom);
          setPlayerUid(savedUid);
        })
        .catch(() => {
          localStorage.removeItem('dnd_room_code');
          localStorage.removeItem('dnd_player_uid');
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  // Real-time synchronization (SSE with fallback polling)
  useEffect(() => {
    if (!room?.roomCode) return;
    const roomCode = room.roomCode;

    let eventSource: EventSource | null = null;
    let pollInterval: any = null;

    try {
      eventSource = new EventSource(`/api/rooms/${roomCode}/events`);
      eventSource.onmessage = (event) => {
        try {
          const updated = JSON.parse(event.data);
          setRoom(updated);
        } catch {
          // ignore
        }
      };
      eventSource.onerror = () => {
        // fallback to polling if SSE drops
        if (!pollInterval) {
          pollInterval = setInterval(async () => {
            try {
              const fresh = await api.fetchRoom(roomCode);
              setRoom(fresh);
            } catch {
              // ignore
            }
          }, 2000);
        }
      };
    } catch {
      pollInterval = setInterval(async () => {
        try {
          const fresh = await api.fetchRoom(roomCode);
          setRoom(fresh);
        } catch {
          // ignore
        }
      }, 2000);
    }

    return () => {
      if (eventSource) eventSource.close();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [room?.roomCode]);

  // Handle Room Creation
  const handleCreateRoom = async (
    nickname: string,
    color: string,
    customChores?: { chore: string; effort: EffortLevel }[]
  ) => {
    setIsLoading(true);
    setGeneralError(null);
    try {
      const res = await api.createRoom(nickname, color, customChores);
      setRoom(res.room);
      setPlayerUid(res.playerUid);
      localStorage.setItem('dnd_room_code', res.room.roomCode);
      localStorage.setItem('dnd_player_uid', res.playerUid);
    } catch (err: any) {
      setGeneralError(err.message || 'Failed to create room');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Room Join
  const handleJoinRoom = async (roomCode: string, nickname: string, color?: string) => {
    setIsLoading(true);
    setGeneralError(null);
    try {
      const res = await api.joinRoom(roomCode, nickname, color);
      setRoom(res.room);
      setPlayerUid(res.playerUid);
      localStorage.setItem('dnd_room_code', res.room.roomCode);
      localStorage.setItem('dnd_player_uid', res.playerUid);
    } catch (err: any) {
      setGeneralError(err.message || 'Failed to join room');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const currentPlayer = room && playerUid ? room.players[playerUid] : null;

  // Check turn order
  const isMyTurn =
    room && currentPlayer
      ? room.turnOrder.length <= 1 || room.turnOrder[room.currentTurn] === currentPlayer.uid
      : false;

  const currentTurnPlayer =
    room && room.turnOrder.length > 0
      ? room.players[room.turnOrder[room.currentTurn]]
      : null;

  const hasActiveChore = currentPlayer?.activeTile !== null;

  // Dice Roll Execution with 1.2s tumble animation
  const handleRollDie = async () => {
    if (!room || !currentPlayer || isRolling) return;
    if (hasActiveChore) {
      setGeneralError(
        `You already hold active Tile ${currentPlayer.activeTile}! Finish and submit proof first.`
      );
      return;
    }

    setGeneralError(null);
    setIsRolling(true);
    playDiceRollSound();

    // Start rapid face shuffle
    rollIntervalRef.current = setInterval(() => {
      setDisplayDiceValue((prev) => (prev % 6) + 1);
    }, 70);

    try {
      const result = await api.rollDie(room.roomCode, currentPlayer.uid);

      // Settle animation
      setTimeout(() => {
        if (rollIntervalRef.current) {
          clearInterval(rollIntervalRef.current);
          rollIntervalRef.current = null;
        }

        if (result.passed) {
          setIsRolling(false);
          setGeneralError(result.message || 'No eligible tiles remaining today. Turn passed!');
          setRoom(result.room);
        } else if (result.rolledTile) {
          setDisplayDiceValue(result.rolledTile);
          playDiceLandSound();
          setIsRolling(false);
          setRoom(result.room);
        }
      }, 1100);
    } catch (err: any) {
      if (rollIntervalRef.current) {
        clearInterval(rollIntervalRef.current);
      }
      setIsRolling(false);
      setGeneralError(err.message || 'Roll failed');
    }
  };

  // Submit Proof to Gemini AI Referee
  const handleSubmitProof = async (imageBase64: string, isDemoOverride: boolean) => {
    if (!room || !currentPlayer || !activeProofTile) return;

    setIsSubmittingProof(true);
    try {
      const result = await api.verifyProof(
        room.roomCode,
        currentPlayer.uid,
        activeProofTile.number,
        imageBase64,
        'image/jpeg',
        isDemoOverride
      );

      setRoom(result.room);
      setActiveProofTile(null);

      // Open Verdict Modal
      setVerdictModalData({
        tile: result.tile,
        verdict: result.verdict,
        isApproved: result.isApproved,
      });
    } catch (err: any) {
      alert('Verification error: ' + err.message);
    } finally {
      setIsSubmittingProof(false);
    }
  };

  // Steal an expired tile
  const handleStealTile = async (tile: Tile) => {
    if (!room || !currentPlayer) return;
    playClickSound();

    try {
      const res = await api.stealTile(room.roomCode, currentPlayer.uid, tile.number);
      playStealAlarmSound();
      setRoom(res.room);
      // Auto-open proof modal for stealer
      setActiveProofTile(res.tile);
    } catch (err: any) {
      alert(err.message || 'Steal failed');
    }
  };

  // House Vote Override
  const handleOverrideTile = async (tile: Tile) => {
    if (!room || !currentPlayer) return;
    playClickSound();
    try {
      const res = await api.overrideVerdict(room.roomCode, currentPlayer.uid, tile.number);
      setRoom(res.room);
      if (verdictModalData) {
        setVerdictModalData(null);
      }
    } catch (err: any) {
      alert(err.message || 'Override failed');
    }
  };

  // Save Custom Chores
  const handleSaveChores = async (chores: { chore: string; effort: EffortLevel }[]) => {
    if (!room) return;
    const res = await api.updateChores(room.roomCode, chores);
    setRoom(res.room);
  };

  // Save Settings
  const handleSaveSettings = async (settings: Partial<RoomSettings>) => {
    if (!room) return;
    const res = await api.updateSettings(room.roomCode, settings);
    setRoom(res.room);
  };

  // Simulate Daily Reset
  const handleSimulateDailyReset = async () => {
    if (!room) return;
    playClickSound();
    try {
      const res = await api.resetDaily(room.roomCode);
      setRoom(res.room);
    } catch (err: any) {
      alert('Reset failed: ' + err.message);
    }
  };

  // Add Housemate (for local testing)
  const handleAddPlayer = async (nickname: string) => {
    if (!room) return;
    const res = await api.joinRoom(room.roomCode, nickname);
    setRoom(res.room);
    setPlayerUid(res.playerUid);
    localStorage.setItem('dnd_player_uid', res.playerUid);
  };

  // Switch Active Player
  const handleSelectPlayer = (uid: string) => {
    setPlayerUid(uid);
    localStorage.setItem('dnd_player_uid', uid);
    setIsLobbyOpen(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-amber-400 font-mono text-sm">
        <div className="flex items-center gap-3">
          <Dices className="w-6 h-6 animate-spin text-amber-400" />
          <span>Entering Dice &amp; Dominate...</span>
        </div>
      </div>
    );
  }

  // Not in a room: Show Home Join Screen
  if (!room || !currentPlayer) {
    return (
      <HomeJoinScreen
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        isLoading={isLoading}
      />
    );
  }

  // Active chore details for banner
  const activeTileObj =
    currentPlayer.activeTile !== null
      ? room.tiles.find((t) => t.number === currentPlayer.activeTile)
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* Top Bar Navigation */}
      <TopBar
        roomCode={room.roomCode}
        currentPlayer={currentPlayer}
        onOpenLobby={() => setIsLobbyOpen(true)}
        onOpenChores={() => setIsChoresManagerOpen(true)}
        onOpenRules={() => setIsRulesOpen(true)}
        onRollClick={handleRollDie}
        isRolling={isRolling}
        canRoll={isMyTurn && !hasActiveChore}
        soundMuted={soundMuted}
        onToggleSound={setSoundMutedState}
      />

      {/* Main Game Shell Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* Error / Alert banner */}
        {generalError && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{generalError}</span>
            </div>
            <button
              type="button"
              onClick={() => setGeneralError(null)}
              className="text-slate-400 hover:text-slate-200 font-bold ml-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Turn Status & Live Dice Centerpiece Strip */}
        <section className="rounded-3xl bg-slate-900 border border-slate-800 p-5 md:p-6 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Left: Turn Information */}
          <div className="space-y-2 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-mono">
              <span
                className="w-2.5 h-2.5 rounded-full shadow-sm"
                style={{ backgroundColor: currentTurnPlayer?.color || '#F59E0B' }}
              />
              <span className="text-slate-300">
                {isMyTurn ? "It's your turn to roll!" : `Turn: ${currentTurnPlayer?.nickname || 'Housemate'}`}
              </span>
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-slate-100 tracking-tight">
              6-Tile Household Battle
            </h2>

            <p className="text-xs text-slate-400 max-w-md">
              Roll the die to claim territory. The smart roll avoids repeated chores today. Upload proof for AI referee inspection!
            </p>
          </div>

          {/* Center / Right: Interactive Dice Roll Widget */}
          <div className="flex items-center gap-5">
            <DiceDie
              value={displayDiceValue}
              isRolling={isRolling}
              disabled={!isMyTurn || hasActiveChore}
              onClick={handleRollDie}
              size="lg"
            />

            <div className="space-y-2 text-left">
              {hasActiveChore && activeTileObj ? (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase text-amber-400 block">
                    Your Active Chore
                  </span>
                  <div className="text-sm font-bold text-slate-100">
                    Tile {activeTileObj.number}: {activeTileObj.chore}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProofTile(activeTileObj)}
                    className="py-2 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Submit Proof Photo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400 block">
                    {isMyTurn ? 'Tap die or button to roll' : `Waiting for ${currentTurnPlayer?.nickname || 'housemate'}...`}
                  </span>
                  <button
                    type="button"
                    onClick={handleRollDie}
                    disabled={!isMyTurn || isRolling}
                    className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-black transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
                    <span>{isRolling ? 'Rolling...' : 'Roll Smart Die'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6-Tile Territory Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
            <span className="uppercase tracking-wider font-bold">
              Territory Map (Tiles 1 to 6)
            </span>
            <span>
              {room.tiles.filter((t) => t.state === 'CLAIMED').length} / 6 Claimed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {room.tiles.map((tile) => (
              <TerritoryTile
                key={tile.number}
                tile={tile}
                players={room.players}
                currentPlayerUid={currentPlayer.uid}
                onOpenProofModal={(t) => setActiveProofTile(t)}
                onStealTile={handleStealTile}
                onOverrideTile={handleOverrideTile}
                onViewPhoto={(t) => setViewPhotoTile(t)}
              />
            ))}
          </div>
        </section>

        {/* Bottom Split: Leaderboard & Activity Feed */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
          {/* Leaderboard + Fairness Meter (2 Cols on Desktop) */}
          <div className="lg:col-span-2">
            <LeaderboardView room={room} onResetDaily={handleSimulateDailyReset} />
          </div>

          {/* Activity Feed (1 Col on Desktop) */}
          <div className="lg:col-span-1">
            <ActivityFeed events={room.events} players={room.players} />
          </div>
        </section>
      </main>

      {/* Modals & Drawers */}
      {activeProofTile && (
        <CameraProofModal
          tile={activeProofTile}
          isOpen={Boolean(activeProofTile)}
          onClose={() => setActiveProofTile(null)}
          onSubmitProof={handleSubmitProof}
          isSubmitting={isSubmittingProof}
        />
      )}

      {verdictModalData && (
        <VerdictModal
          tile={verdictModalData.tile}
          verdict={verdictModalData.verdict}
          isApproved={verdictModalData.isApproved}
          isOpen={Boolean(verdictModalData)}
          onClose={() => setVerdictModalData(null)}
          onRetry={() => {
            const t = verdictModalData.tile;
            setVerdictModalData(null);
            setActiveProofTile(t);
          }}
          onOverride={() => {
            handleOverrideTile(verdictModalData.tile);
          }}
        />
      )}

      {viewPhotoTile && (
        <PhotoPreviewModal
          tile={viewPhotoTile}
          players={room.players}
          isOpen={Boolean(viewPhotoTile)}
          onClose={() => setViewPhotoTile(null)}
        />
      )}

      {isLobbyOpen && (
        <RoomLobbyModal
          room={room}
          currentPlayerUid={currentPlayer.uid}
          isOpen={isLobbyOpen}
          onClose={() => setIsLobbyOpen(false)}
          onSelectPlayer={handleSelectPlayer}
          onAddPlayer={handleAddPlayer}
        />
      )}

      {isChoresManagerOpen && (
        <ChoreDataManagerModal
          room={room}
          isOpen={isChoresManagerOpen}
          onClose={() => setIsChoresManagerOpen(false)}
          onSaveChores={handleSaveChores}
          onSaveSettings={handleSaveSettings}
        />
      )}

      {isRulesOpen && (
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      )}
    </div>
  );
}
