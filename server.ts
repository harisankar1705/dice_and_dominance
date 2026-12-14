import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = 3000;

// Initialize Google GenAI on the server
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Types & Data Model
export type TileState = 'OPEN' | 'ASSIGNED' | 'PENDING_REVIEW' | 'CLAIMED' | 'STEALABLE';
export type EffortLevel = 'low' | 'medium' | 'high';

export interface ActiveVote {
  initiatorUid: string;
  votes: Record<string, boolean>;
  requiredApprovals: number;
  totalEligibleVoters: number;
  status: 'voting' | 'passed' | 'failed';
  createdAt: number;
}

export interface Tile {
  number: number; // 1..6
  chore: string;
  effort: EffortLevel;
  state: TileState;
  assigneeUid: string | null;
  ownerUid: string | null;
  assignedAt: number | null;
  deadline: number | null;
  photoUrl: string | null;
  aiVerdict: {
    approved: boolean;
    confidence: number;
    reason: string;
  } | null;
  rejectCount: number;
  isSteal: boolean;
  activeVote?: ActiveVote | null;
}

export interface Player {
  uid: string;
  nickname: string;
  color: string;
  choresToday: number[];
  activeTile: number | null;
  dailyScore: number;
  weeklyScore: number;
  streakDays: number;
}

export interface GameEvent {
  id: string;
  type:
    | 'roll'
    | 'claim'
    | 'reject'
    | 'steal'
    | 'reset'
    | 'join'
    | 'pass'
    | 'stealable'
    | 'vote_started'
    | 'vote_cast'
    | 'vote_passed'
    | 'vote_failed';
  uid?: string;
  nickname?: string;
  tile?: number;
  chore?: string;
  points?: number;
  speedBonus?: boolean;
  stealBonus?: boolean;
  reason?: string;
  at: number;
}

export interface RoomSettings {
  deadlineMinutes: number;
  stealBonusPct: number;
  weeklyReward: string;
}

export interface Room {
  roomCode: string;
  hostUid: string;
  status: 'lobby' | 'playing';
  dayKey: string;
  turnOrder: string[];
  currentTurn: number;
  settings: RoomSettings;
  players: Record<string, Player>;
  tiles: Tile[];
  events: GameEvent[];
}

// Data persistence
const DATA_DIR = path.resolve(__dirname, 'data');
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let rooms: Record<string, Room> = {};

function loadRooms() {
  try {
    if (fs.existsSync(ROOMS_FILE)) {
      const content = fs.readFileSync(ROOMS_FILE, 'utf-8');
      rooms = JSON.parse(content);
    }
  } catch (err) {
    console.error('Failed to load rooms:', err);
    rooms = {};
  }
}

function saveRooms() {
  try {
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(rooms, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save rooms:', err);
  }
}

loadRooms();

// SSE listeners for live multiplayer sync across devices/tabs
const sseClients: Record<string, Response[]> = {};

function broadcastRoom(roomCode: string) {
  const room = rooms[roomCode];
  if (!room) return;
  const clients = sseClients[roomCode] || [];
  const payload = `data: ${JSON.stringify(room)}\n\n`;
  for (const client of clients) {
    try {
      client.write(payload);
    } catch {
      // client disconnected
    }
  }
}

// Helpers
const PALETTE = ['#E53935', '#1E88E5', '#43A047', '#FDD835', '#8E24AA', '#FB8C00'];

function getDefaultTiles(): Tile[] {
  return [
    {
      number: 1,
      chore: 'Wash the dishes',
      effort: 'high',
      state: 'OPEN',
      assigneeUid: null,
      ownerUid: null,
      assignedAt: null,
      deadline: null,
      photoUrl: null,
      aiVerdict: null,
      rejectCount: 0,
      isSteal: false,
    },
    {
      number: 2,
      chore: 'Take out the bin',
      effort: 'low',
      state: 'OPEN',
      assigneeUid: null,
      ownerUid: null,
      assignedAt: null,
      deadline: null,
      photoUrl: null,
      aiVerdict: null,
      rejectCount: 0,
      isSteal: false,
    },
    {
      number: 3,
      chore: 'Fold the laundry',
      effort: 'medium',
      state: 'OPEN',
      assigneeUid: null,
      ownerUid: null,
      assignedAt: null,
      deadline: null,
      photoUrl: null,
      aiVerdict: null,
      rejectCount: 0,
      isSteal: false,
    },
    {
      number: 4,
      chore: 'Sweep the floor',
      effort: 'medium',
      state: 'OPEN',
      assigneeUid: null,
      ownerUid: null,
      assignedAt: null,
      deadline: null,
      photoUrl: null,
      aiVerdict: null,
      rejectCount: 0,
      isSteal: false,
    },
    {
      number: 5,
      chore: 'Clear the table',
      effort: 'low',
      state: 'OPEN',
      assigneeUid: null,
      ownerUid: null,
      assignedAt: null,
      deadline: null,
      photoUrl: null,
      aiVerdict: null,
      rejectCount: 0,
      isSteal: false,
    },
    {
      number: 6,
      chore: 'Make the bed',
      effort: 'low',
      state: 'OPEN',
      assigneeUid: null,
      ownerUid: null,
      assignedAt: null,
      deadline: null,
      photoUrl: null,
      aiVerdict: null,
      rejectCount: 0,
      isSteal: false,
    },
  ];
}

function getTodayKey(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Audit tile deadlines & perform daily reset if date rolled over
function syncRoomState(room: Room): boolean {
  let changed = false;
  const now = Date.now();
  const today = getTodayKey();

  // Daily reset check
  if (room.dayKey !== today) {
    // Find Daily Dominator (player owning most claimed tiles)
    const counts: Record<string, number> = {};
    for (const t of room.tiles) {
      if (t.state === 'CLAIMED' && t.ownerUid) {
        counts[t.ownerUid] = (counts[t.ownerUid] || 0) + 1;
      }
    }
    let topPlayer: string | null = null;
    let maxOwned = 0;
    for (const [uid, count] of Object.entries(counts)) {
      if (count > maxOwned) {
        maxOwned = count;
        topPlayer = uid;
      }
    }
    if (topPlayer && room.players[topPlayer]) {
      room.players[topPlayer].dailyScore += 10;
      room.players[topPlayer].weeklyScore += 10;
    }

    // Reset tiles to OPEN
    for (const t of room.tiles) {
      t.state = 'OPEN';
      t.assigneeUid = null;
      t.ownerUid = null;
      t.assignedAt = null;
      t.deadline = null;
      t.photoUrl = null;
      t.aiVerdict = null;
      t.rejectCount = 0;
      t.isSteal = false;
    }

    // Reset daily player trackers
    for (const p of Object.values(room.players)) {
      p.choresToday = [];
      p.activeTile = null;
      p.dailyScore = 0;
      p.streakDays = (p.streakDays || 0) + 1;
    }

    room.dayKey = today;
    room.events.unshift({
      id: `evt_${Date.now()}_reset`,
      type: 'reset',
      reason: 'Daily territory reset! Chores opened for the day.',
      at: now,
    });
    changed = true;
  }

  // Check expired deadlines
  for (const t of room.tiles) {
    if (t.state === 'ASSIGNED' && t.deadline && now > t.deadline) {
      t.state = 'STEALABLE';
      const assignee = t.assigneeUid ? room.players[t.assigneeUid] : null;
      room.events.unshift({
        id: `evt_${Date.now()}_stealable_${t.number}`,
        type: 'stealable',
        tile: t.number,
        chore: t.chore,
        nickname: assignee?.nickname,
        at: now,
      });
      changed = true;
    }
  }

  return changed;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // SSE Route for live state streaming
  app.get('/api/rooms/:roomCode/events', (req: Request, res: Response) => {
    const roomCode = req.params.roomCode.toUpperCase();
    const room = rooms[roomCode];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    if (!sseClients[roomCode]) {
      sseClients[roomCode] = [];
    }
    sseClients[roomCode].push(res);

    // Send initial snapshot
    res.write(`data: ${JSON.stringify(room)}\n\n`);

    req.on('close', () => {
      sseClients[roomCode] = (sseClients[roomCode] || []).filter((c) => c !== res);
    });
  });

  // POST /api/rooms - Create Room
  app.post('/api/rooms', (req: Request, res: Response) => {
    const { nickname, playerColor, customChores, settings } = req.body;
    if (!nickname || typeof nickname !== 'string') {
      res.status(400).json({ error: 'Nickname is required' });
      return;
    }

    let code = generateRoomCode();
    while (rooms[code]) {
      code = generateRoomCode();
    }

    const hostUid = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const assignedColor = playerColor || PALETTE[0];

    const tiles = Array.isArray(customChores) && customChores.length === 6
      ? customChores.map((c: any, idx: number) => ({
          number: idx + 1,
          chore: c.chore || `Chore ${idx + 1}`,
          effort: c.effort || (idx === 0 ? 'high' : idx < 3 ? 'medium' : 'low'),
          state: 'OPEN' as TileState,
          assigneeUid: null,
          ownerUid: null,
          assignedAt: null,
          deadline: null,
          photoUrl: null,
          aiVerdict: null,
          rejectCount: 0,
          isSteal: false,
        }))
      : getDefaultTiles();

    const room: Room = {
      roomCode: code,
      hostUid,
      status: 'playing',
      dayKey: getTodayKey(),
      turnOrder: [hostUid],
      currentTurn: 0,
      settings: {
        deadlineMinutes: Number(settings?.deadlineMinutes) || 30,
        stealBonusPct: Number(settings?.stealBonusPct) || 50,
        weeklyReward: settings?.weeklyReward || 'Pick the Sunday movie',
      },
      players: {
        [hostUid]: {
          uid: hostUid,
          nickname: nickname.trim(),
          color: assignedColor,
          choresToday: [],
          activeTile: null,
          dailyScore: 0,
          weeklyScore: 0,
          streakDays: 1,
        },
      },
      tiles,
      events: [
        {
          id: `evt_${Date.now()}_init`,
          type: 'join',
          uid: hostUid,
          nickname: nickname.trim(),
          at: Date.now(),
        },
      ],
    };

    rooms[code] = room;
    saveRooms();

    res.json({ room, playerUid: hostUid });
  });

  // POST /api/rooms/join - Join Room
  app.post('/api/rooms/join', (req: Request, res: Response) => {
    const { roomCode, nickname, preferredColor } = req.body;
    if (!roomCode || !nickname) {
      res.status(400).json({ error: 'Room code and nickname required' });
      return;
    }

    const code = roomCode.toUpperCase().trim();
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found. Check the 6-character code.' });
      return;
    }

    syncRoomState(room);

    // Pick an unused color or preferred
    const usedColors = Object.values(room.players).map((p) => p.color);
    const availableColor = preferredColor && !usedColors.includes(preferredColor)
      ? preferredColor
      : PALETTE.find((c) => !usedColors.includes(c)) || PALETTE[Math.floor(Math.random() * PALETTE.length)];

    const playerUid = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    room.players[playerUid] = {
      uid: playerUid,
      nickname: nickname.trim(),
      color: availableColor,
      choresToday: [],
      activeTile: null,
      dailyScore: 0,
      weeklyScore: 0,
      streakDays: 1,
    };

    room.turnOrder.push(playerUid);
    room.events.unshift({
      id: `evt_${Date.now()}_join`,
      type: 'join',
      uid: playerUid,
      nickname: nickname.trim(),
      at: Date.now(),
    });

    saveRooms();
    broadcastRoom(code);

    res.json({ room, playerUid });
  });

  // GET /api/rooms/:roomCode - Get Room State
  app.get('/api/rooms/:roomCode', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const changed = syncRoomState(room);
    if (changed) {
      saveRooms();
      broadcastRoom(code);
    }

    res.json({ room });
  });

  // POST /api/rooms/:roomCode/roll - Smart Roll Die
  app.post('/api/rooms/:roomCode/roll', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { playerUid } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    syncRoomState(room);

    const player = room.players[playerUid];
    if (!player) {
      res.status(403).json({ error: 'Player not recognized in room' });
      return;
    }

    // Check if player already has an unfinished chore
    if (player.activeTile !== null) {
      res.status(400).json({ error: `You already hold active Tile ${player.activeTile}. Finish or submit proof first!` });
      return;
    }

    // Check turn order in multiplayer (allow any roll in single player room)
    if (room.turnOrder.length > 1) {
      const currentTurnUid = room.turnOrder[room.currentTurn];
      if (currentTurnUid !== playerUid) {
        const currentName = room.players[currentTurnUid]?.nickname || 'Another player';
        res.status(400).json({ error: `It is ${currentName}'s turn to roll!` });
        return;
      }
    }

    // Eligible tiles = OPEN tiles the player hasn't had today
    const eligibleTiles = room.tiles.filter(
      (t) => t.state === 'OPEN' && !player.choresToday.includes(t.number)
    );

    if (eligibleTiles.length === 0) {
      // Pass turn to next player
      room.currentTurn = (room.currentTurn + 1) % room.turnOrder.length;
      room.events.unshift({
        id: `evt_${Date.now()}_pass`,
        type: 'pass',
        uid: playerUid,
        nickname: player.nickname,
        reason: 'No eligible tiles left today. Turn passed to next housemate.',
        at: Date.now(),
      });
      saveRooms();
      broadcastRoom(code);
      res.json({ passed: true, message: 'No eligible tiles left for you today. Turn passed!', room });
      return;
    }

    // Random choice among eligible tiles
    const pickedTile = eligibleTiles[Math.floor(Math.random() * eligibleTiles.length)];
    const deadlineMs = (room.settings.deadlineMinutes || 30) * 60 * 1000;
    const now = Date.now();

    pickedTile.state = 'ASSIGNED';
    pickedTile.assigneeUid = playerUid;
    pickedTile.assignedAt = now;
    pickedTile.deadline = now + deadlineMs;
    pickedTile.isSteal = false;
    pickedTile.rejectCount = 0;
    pickedTile.aiVerdict = null;

    player.choresToday.push(pickedTile.number);
    player.activeTile = pickedTile.number;

    // Advance turn
    room.currentTurn = (room.currentTurn + 1) % room.turnOrder.length;

    room.events.unshift({
      id: `evt_${Date.now()}_roll`,
      type: 'roll',
      uid: playerUid,
      nickname: player.nickname,
      tile: pickedTile.number,
      chore: pickedTile.chore,
      at: now,
    });

    saveRooms();
    broadcastRoom(code);

    res.json({ rolledTile: pickedTile.number, tile: pickedTile, room });
  });

  // POST /api/rooms/:roomCode/verify-proof - AI Referee Multimodal Evaluation (Real AI only, no demo mode)
  app.post('/api/rooms/:roomCode/verify-proof', async (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { playerUid, tileNumber, imageBase64, mimeType = 'image/jpeg' } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const tile = room.tiles.find((t) => t.number === Number(tileNumber));
    if (!tile) {
      res.status(404).json({ error: 'Tile not found' });
      return;
    }

    const player = room.players[playerUid];
    if (!player) {
      res.status(403).json({ error: 'Player not recognized' });
      return;
    }

    if (tile.assigneeUid !== playerUid) {
      res.status(403).json({ error: 'You are not assigned to this tile' });
      return;
    }

    // Mark as PENDING_REVIEW
    tile.state = 'PENDING_REVIEW';
    broadcastRoom(code);

    let verdict: { approved: boolean; confidence: number; reason: string };

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not set on the server');
      }

      const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');

      const systemInstruction = `You are the referee of a household chore game called Dice & Dominate.
You will receive ONE photo and the name of ONE chore.
Decide whether the photo shows that chore has been completed.

Reply with JSON only, in exactly this shape:
{
  "approved": true or false,
  "confidence": a number from 0.0 to 1.0,
  "reason": "one short, friendly, game-style sentence (max 20 words)"
}

Guidelines per chore:
- Wash the dishes: clean dishes on a rack or shelf, empty or clean sink.
- Take out the bin: empty bin, fresh liner, or bag placed outside.
- Fold the laundry: neatly folded clothes in a stack or drawer.
- Sweep the floor: clear, clean floor with no visible dirt or clutter.
- Clear the table: empty or wiped table surface.
- Make the bed: sheets straightened, pillows arranged, blanket laid flat.
- Any other household chore: verify whether the photo reasonably demonstrates genuine real-world completion of the requested chore.

Rules:
- If the photo does not show the chore at all, approved = false.
- If the photo looks like a screenshot, a photo of a screen, or a stock image, approved = false and say so.
- Be fair but strict. Partly done chores are not approved.
- Never be rude to the player. Keep tone fun and competitive.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: cleanBase64,
              },
            },
            {
              text: `Chore Name: "${tile.chore}" (Effort level: ${tile.effort}). Please evaluate this proof photo carefully.`,
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              approved: { type: Type.BOOLEAN },
              confidence: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ['approved', 'confidence', 'reason'],
          },
        },
      });

      const textOutput = response.text || '{}';
      verdict = JSON.parse(textOutput);
    } catch (err: any) {
      console.error('Gemini referee error:', err);
      verdict = {
        approved: false,
        confidence: 0.4,
        reason: `AI Referee issue: ${err.message || 'Verification unavailable'}. Team mate voting required.`,
      };
    }

    tile.aiVerdict = verdict;
    tile.photoUrl = imageBase64.slice(0, 50000); // store preview

    const isApproved = verdict.approved === true && verdict.confidence >= 0.7;

    if (isApproved) {
      tile.state = 'CLAIMED';
      tile.ownerUid = playerUid;
      tile.activeVote = null;

      // Calculate points
      let basePoints = tile.effort === 'high' ? 20 : tile.effort === 'medium' ? 15 : 10;
      let speedBonus = false;
      const now = Date.now();

      // Speed bonus if done in under half the deadline
      if (tile.assignedAt && tile.deadline) {
        const totalDuration = tile.deadline - tile.assignedAt;
        const elapsed = now - tile.assignedAt;
        if (elapsed <= totalDuration / 2) {
          speedBonus = true;
          basePoints += 5;
        }
      }

      // Steal bonus (+50%)
      if (tile.isSteal) {
        basePoints = Math.round(basePoints * (1 + (room.settings.stealBonusPct || 50) / 100));
      }

      player.dailyScore += basePoints;
      player.weeklyScore += basePoints;
      player.activeTile = null;

      room.events.unshift({
        id: `evt_${Date.now()}_claim`,
        type: 'claim',
        uid: playerUid,
        nickname: player.nickname,
        tile: tile.number,
        chore: tile.chore,
        points: basePoints,
        speedBonus,
        stealBonus: tile.isSteal,
        reason: verdict.reason,
        at: now,
      });
    } else {
      // Rejection: return to ASSIGNED
      tile.state = 'ASSIGNED';
      tile.rejectCount = (tile.rejectCount || 0) + 1;

      room.events.unshift({
        id: `evt_${Date.now()}_reject`,
        type: 'reject',
        uid: playerUid,
        nickname: player.nickname,
        tile: tile.number,
        chore: tile.chore,
        reason: verdict.reason,
        at: Date.now(),
      });
    }

    saveRooms();
    broadcastRoom(code);

    res.json({ verdict, isApproved, tile, room });
  });

  // POST /api/rooms/:roomCode/start-vote - Initiate Teammate Voting on Proof
  app.post('/api/rooms/:roomCode/start-vote', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { playerUid, tileNumber } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const tile = room.tiles.find((t) => t.number === Number(tileNumber));
    if (!tile) {
      res.status(404).json({ error: 'Tile not found' });
      return;
    }

    const player = room.players[playerUid];
    if (!player) {
      res.status(403).json({ error: 'Player not recognized' });
      return;
    }

    if (!tile.photoUrl) {
      res.status(400).json({ error: 'Cannot start teammate voting without a photo proof submission' });
      return;
    }

    // Teammate voters: all players other than the assignee (or solo player)
    const allPlayerUids = Object.keys(room.players);
    const otherUids = allPlayerUids.filter((uid) => uid !== tile.assigneeUid);
    const totalEligible = otherUids.length > 0 ? otherUids.length : 1;
    const requiredApprovals = Math.max(1, Math.ceil(totalEligible / 2));

    tile.activeVote = {
      initiatorUid: playerUid,
      votes: {},
      requiredApprovals,
      totalEligibleVoters: totalEligible,
      status: 'voting',
      createdAt: Date.now(),
    };

    room.events.unshift({
      id: `evt_${Date.now()}_vote_started`,
      type: 'vote_started',
      uid: playerUid,
      nickname: player.nickname,
      tile: tile.number,
      chore: tile.chore,
      reason: `${player.nickname} called a teammate vote to review Tile ${tile.number} (${tile.chore}).`,
      at: Date.now(),
    });

    saveRooms();
    broadcastRoom(code);

    res.json({ success: true, activeVote: tile.activeVote, tile, room });
  });

  // POST /api/rooms/:roomCode/cast-vote - Cast a Teammate Vote
  app.post('/api/rooms/:roomCode/cast-vote', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { playerUid, tileNumber, approve } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const tile = room.tiles.find((t) => t.number === Number(tileNumber));
    if (!tile || !tile.activeVote || tile.activeVote.status !== 'voting') {
      res.status(400).json({ error: 'No active teammate voting for this tile' });
      return;
    }

    const player = room.players[playerUid];
    if (!player) {
      res.status(403).json({ error: 'Player not recognized' });
      return;
    }

    // Assignee cannot vote on their own chore unless solo room
    const totalPlayers = Object.keys(room.players).length;
    if (totalPlayers > 1 && playerUid === tile.assigneeUid) {
      res.status(400).json({ error: 'Only other teammates can vote on this chore proof' });
      return;
    }

    tile.activeVote.votes[playerUid] = Boolean(approve);

    // Tally votes
    let approvals = 0;
    let rejections = 0;
    for (const v of Object.values(tile.activeVote.votes)) {
      if (v) approvals++;
      else rejections++;
    }

    const now = Date.now();
    const assignee = tile.assigneeUid ? room.players[tile.assigneeUid] : null;

    if (approvals >= tile.activeVote.requiredApprovals) {
      // Teammate vote PASSED!
      tile.activeVote.status = 'passed';
      tile.state = 'CLAIMED';
      tile.ownerUid = tile.assigneeUid;

      let basePoints = tile.effort === 'high' ? 20 : tile.effort === 'medium' ? 15 : 10;
      if (tile.isSteal) {
        basePoints = Math.round(basePoints * (1 + (room.settings.stealBonusPct || 50) / 100));
      }

      if (assignee) {
        assignee.dailyScore += basePoints;
        assignee.weeklyScore += basePoints;
        assignee.activeTile = null;
      }

      tile.aiVerdict = {
        approved: true,
        confidence: 1.0,
        reason: `Approved by teammate voting (${approvals}/${tile.activeVote.requiredApprovals} votes)! Tile claimed.`,
      };

      room.events.unshift({
        id: `evt_${now}_vote_passed`,
        type: 'vote_passed',
        uid: playerUid,
        nickname: player.nickname,
        tile: tile.number,
        chore: tile.chore,
        points: basePoints,
        reason: `Teammates voted to approve Tile ${tile.number} (${tile.chore})! +${basePoints} PTS`,
        at: now,
      });
    } else if (rejections > tile.activeVote.totalEligibleVoters - tile.activeVote.requiredApprovals) {
      // Teammate vote FAILED
      tile.activeVote.status = 'failed';
      tile.state = 'ASSIGNED';

      room.events.unshift({
        id: `evt_${now}_vote_failed`,
        type: 'vote_failed',
        uid: playerUid,
        nickname: player.nickname,
        tile: tile.number,
        chore: tile.chore,
        reason: `Teammate vote rejected Tile ${tile.number} (${tile.chore}). Photo must be retaken.`,
        at: now,
      });
    } else {
      room.events.unshift({
        id: `evt_${now}_vote_cast`,
        type: 'vote_cast',
        uid: playerUid,
        nickname: player.nickname,
        tile: tile.number,
        reason: `${player.nickname} voted ${approve ? 'YES (Approve)' : 'NO (Reject)'} on Tile ${tile.number}`,
        at: now,
      });
    }

    saveRooms();
    broadcastRoom(code);

    res.json({ success: true, activeVote: tile.activeVote, tile, room });
  });

  // POST /api/rooms/:roomCode/steal - Steal an Expired Tile
  app.post('/api/rooms/:roomCode/steal', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { playerUid, tileNumber } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    syncRoomState(room);

    const tile = room.tiles.find((t) => t.number === Number(tileNumber));
    if (!tile) {
      res.status(404).json({ error: 'Tile not found' });
      return;
    }

    const stealer = room.players[playerUid];
    if (!stealer) {
      res.status(403).json({ error: 'Stealer player not found' });
      return;
    }

    // Rules from guide:
    // 1. Tile must be in STEALABLE state (or deadline passed)
    const isStealable = tile.state === 'STEALABLE' || (tile.state === 'ASSIGNED' && tile.deadline && Date.now() > tile.deadline);
    if (!isStealable) {
      res.status(400).json({ error: 'This tile is not currently stealable!' });
      return;
    }

    // 2. Stealer cannot be the original assignee
    if (tile.assigneeUid === playerUid) {
      res.status(400).json({ error: 'You cannot steal your own expired tile!' });
      return;
    }

    // 3. Stealer cannot have an active chore
    if (stealer.activeTile !== null) {
      res.status(400).json({ error: `You already hold active Tile ${stealer.activeTile}. Finish it first before stealing!` });
      return;
    }

    // 4. Stealer must not have had this tile today
    if (stealer.choresToday.includes(tile.number)) {
      res.status(400).json({ error: 'You have already done or held this chore today!' });
      return;
    }

    const originalAssigneeUid = tile.assigneeUid;
    const originalAssignee = originalAssigneeUid ? room.players[originalAssigneeUid] : null;

    // Apply -5 penalty to original assignee
    if (originalAssignee) {
      originalAssignee.dailyScore = Math.max(0, originalAssignee.dailyScore - 5);
      originalAssignee.weeklyScore = Math.max(0, originalAssignee.weeklyScore - 5);
      if (originalAssignee.activeTile === tile.number) {
        originalAssignee.activeTile = null;
      }
    }

    // Assign tile to stealer with fresh deadline and isSteal flag
    const deadlineMs = (room.settings.deadlineMinutes || 30) * 60 * 1000;
    const now = Date.now();

    tile.state = 'ASSIGNED';
    tile.assigneeUid = playerUid;
    tile.assignedAt = now;
    tile.deadline = now + deadlineMs;
    tile.isSteal = true;
    tile.rejectCount = 0;
    tile.aiVerdict = null;

    stealer.choresToday.push(tile.number);
    stealer.activeTile = tile.number;

    room.events.unshift({
      id: `evt_${Date.now()}_steal`,
      type: 'steal',
      uid: playerUid,
      nickname: stealer.nickname,
      tile: tile.number,
      chore: tile.chore,
      reason: `${stealer.nickname} stole ${tile.chore} from ${originalAssignee?.nickname || 'the previous assignee'} (-5 pts penalty)!`,
      at: now,
    });

    saveRooms();
    broadcastRoom(code);

    res.json({ success: true, tile, room });
  });

  // POST /api/rooms/:roomCode/chores - Upload / Update Original Chores
  app.post('/api/rooms/:roomCode/chores', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { chores } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    if (!Array.isArray(chores) || chores.length !== 6) {
      res.status(400).json({ error: 'Exactly 6 chore definitions are required for the 6 die faces.' });
      return;
    }

    for (let i = 0; i < 6; i++) {
      const incoming = chores[i];
      const existing = room.tiles[i];
      existing.chore = incoming.chore || existing.chore;
      existing.effort = incoming.effort || existing.effort;
    }

    saveRooms();
    broadcastRoom(code);

    res.json({ success: true, tiles: room.tiles, room });
  });

  // POST /api/rooms/:roomCode/settings - Update Settings
  app.post('/api/rooms/:roomCode/settings', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const { settings } = req.body;
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    if (settings) {
      if (settings.deadlineMinutes) room.settings.deadlineMinutes = Number(settings.deadlineMinutes);
      if (settings.stealBonusPct) room.settings.stealBonusPct = Number(settings.stealBonusPct);
      if (settings.weeklyReward) room.settings.weeklyReward = String(settings.weeklyReward);
    }

    saveRooms();
    broadcastRoom(code);

    res.json({ success: true, settings: room.settings, room });
  });

  // POST /api/rooms/:roomCode/reset-daily - Force Daily Reset
  app.post('/api/rooms/:roomCode/reset-daily', (req: Request, res: Response) => {
    const code = req.params.roomCode.toUpperCase();
    const room = rooms[code];
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    // Force rollover
    room.dayKey = 'FORCE_RESET';
    syncRoomState(room);
    saveRooms();
    broadcastRoom(code);

    res.json({ success: true, room });
  });

  // Vite middlewares or static files
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dice & Dominate server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
