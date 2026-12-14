import { Room, Tile, RoomSettings, EffortLevel } from './types';

const API_BASE = '/api';

export async function createRoom(
  nickname: string,
  playerColor?: string,
  customChores?: { chore: string; effort: EffortLevel }[],
  settings?: Partial<RoomSettings>
): Promise<{ room: Room; playerUid: string }> {
  const res = await fetch(`${API_BASE}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, playerColor, customChores, settings }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to create room' }));
    throw new Error(err.error || 'Failed to create room');
  }
  return res.json();
}

export async function joinRoom(
  roomCode: string,
  nickname: string,
  preferredColor?: string
): Promise<{ room: Room; playerUid: string }> {
  const res = await fetch(`${API_BASE}/rooms/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomCode, nickname, preferredColor }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to join room' }));
    throw new Error(err.error || 'Failed to join room');
  }
  return res.json();
}

export async function fetchRoom(roomCode: string): Promise<Room> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Room not found' }));
    throw new Error(err.error || 'Room not found');
  }
  const data = await res.json();
  return data.room;
}

export async function rollDie(
  roomCode: string,
  playerUid: string
): Promise<{ rolledTile?: number; tile?: Tile; room: Room; passed?: boolean; message?: string }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/roll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerUid }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Roll failed' }));
    throw new Error(err.error || 'Roll failed');
  }
  return res.json();
}

export async function verifyProof(
  roomCode: string,
  playerUid: string,
  tileNumber: number,
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<{ verdict: any; isApproved: boolean; tile: Tile; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/verify-proof`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerUid, tileNumber, imageBase64, mimeType }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'AI Verification failed' }));
    throw new Error(err.error || 'AI Verification failed');
  }
  return res.json();
}

export async function stealTile(
  roomCode: string,
  playerUid: string,
  tileNumber: number
): Promise<{ success: boolean; tile: Tile; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/steal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerUid, tileNumber }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Steal failed' }));
    throw new Error(err.error || 'Steal failed');
  }
  return res.json();
}

export async function startTeammateVote(
  roomCode: string,
  playerUid: string,
  tileNumber: number
): Promise<{ success: boolean; activeVote: any; tile: Tile; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/start-vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerUid, tileNumber }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to start vote' }));
    throw new Error(err.error || 'Failed to start vote');
  }
  return res.json();
}

export async function castTeammateVote(
  roomCode: string,
  playerUid: string,
  tileNumber: number,
  approve: boolean
): Promise<{ success: boolean; activeVote: any; tile: Tile; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/cast-vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerUid, tileNumber, approve }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to cast vote' }));
    throw new Error(err.error || 'Failed to cast vote');
  }
  return res.json();
}

export async function updateChores(
  roomCode: string,
  chores: { chore: string; effort: EffortLevel }[]
): Promise<{ success: boolean; tiles: Tile[]; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/chores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chores }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to update chores' }));
    throw new Error(err.error || 'Failed to update chores');
  }
  return res.json();
}

export async function updateSettings(
  roomCode: string,
  settings: Partial<RoomSettings>
): Promise<{ success: boolean; settings: RoomSettings; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to update settings' }));
    throw new Error(err.error || 'Failed to update settings');
  }
  return res.json();
}

export async function resetDaily(roomCode: string): Promise<{ success: boolean; room: Room }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(roomCode)}/reset-daily`, {
    method: 'POST',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Reset failed' }));
    throw new Error(err.error || 'Reset failed');
  }
  return res.json();
}
