export type TileState = 'OPEN' | 'ASSIGNED' | 'PENDING_REVIEW' | 'CLAIMED' | 'STEALABLE';
export type EffortLevel = 'low' | 'medium' | 'high';

export interface AIVerdict {
  approved: boolean;
  confidence: number;
  reason: string;
}

export interface ActiveVote {
  initiatorUid: string;
  votes: Record<string, boolean>; // uid -> approve (true) / reject (false)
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
  aiVerdict: AIVerdict | null;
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
