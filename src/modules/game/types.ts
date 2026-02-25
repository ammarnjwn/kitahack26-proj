/**
 * Game Board System — Type Definitions (Single Player)
 */

/** SDG-based territory categories */
export type SDGType = 'SDG 11' | 'SDG 13' | 'SDG 15';

/** Challenge type per mission */
export type MissionType = 'quiz' | 'photo';

/** A single mission within a territory */
export interface Mission {
    id: string;
    type: MissionType;
    title: string;
    instruction: string;
    sdgType: SDGType;
    targetObject: string;
    lesson: string;
    /** Quiz-specific fields */
    question?: string;
    options?: string[];
    correctAnswer?: number;
    /** State */
    completed: boolean;
    stars: number; // 0-3
}

/** A territory region on the map (e.g. Greenwood has 15 missions; others have 3) */
export interface Territory {
    id: string;
    name: string;
    sdgType: SDGType;
    emoji: string;
    missions: Mission[];
    status: 'unclaimed' | 'in_progress' | 'claimed';
}

/** Full game state (stored in Firebase per user) */
export interface GameState {
    territories: Territory[];
    totalScore: number;
    territoriesClaimed: number;
    startedAt: number;
    lastPlayedAt: number;
    /** XP & Leveling */
    xp: number;
    level: number;
    /** Currency & Inventory */
    diamonds: number;
    inventory: Record<string, number>;
    /** Achievement tracking — id -> timestamp unlocked (ms) */
    achievements?: Record<string, number>;
    /** Total room games played */
    roomGamesPlayed?: number;
    /** Total room game wins */
    roomGamesWon?: number;
}

// ─── ACHIEVEMENTS ────────────────────────────────────────────────────

export interface AchievementDef {
    id: string;
    name: string;
    description: string;
    icon: string;
    diamondReward: number;
    category: 'missions' | 'territories' | 'leveling' | 'score' | 'social' | 'collection';
}

export const ACHIEVEMENTS: AchievementDef[] = [
    // Missions
    { id: 'first_mission',    name: 'First Steps',     description: 'Complete your first mission',          icon: '🌱', diamondReward: 10,  category: 'missions' },
    { id: 'five_missions',    name: 'Explorer',         description: 'Complete 5 missions',                  icon: '🧭', diamondReward: 25,  category: 'missions' },
    { id: 'fifteen_missions', name: 'Adventurer',       description: 'Complete 15 missions',                 icon: '🗺️', diamondReward: 50,  category: 'missions' },
    { id: 'thirty_missions',  name: 'Veteran',          description: 'Complete 30 missions',                 icon: '🎖️', diamondReward: 75,  category: 'missions' },
    { id: 'all_missions',     name: 'Completionist',    description: 'Complete all 39 missions',             icon: '🏅', diamondReward: 200, category: 'missions' },

    // Territories
    { id: 'first_territory',    name: 'Conqueror',    description: 'Claim your first territory',   icon: '🚩', diamondReward: 30,  category: 'territories' },
    { id: 'three_territories',  name: 'Warlord',      description: 'Claim 3 territories',          icon: '⚔️', diamondReward: 75,  category: 'territories' },
    { id: 'all_territories',    name: 'Domination',   description: 'Claim all 5 territories',      icon: '👑', diamondReward: 150, category: 'territories' },

    // Leveling
    { id: 'level_2', name: 'Rising Star',         description: 'Reach Level 2',  icon: '⭐', diamondReward: 15, category: 'leveling' },
    { id: 'level_3', name: 'Earth Defender',       description: 'Reach Level 3',  icon: '🛡️', diamondReward: 30, category: 'leveling' },
    { id: 'level_5', name: 'Sustainability Hero',  description: 'Reach Level 5',  icon: '🦸', diamondReward: 75, category: 'leveling' },

    // Score
    { id: 'score_500',  name: 'Score Hunter', description: 'Earn 500 points',  icon: '🎯', diamondReward: 20,  category: 'score' },
    { id: 'score_2000', name: 'High Roller',  description: 'Earn 2,000 points', icon: '🔥', diamondReward: 50,  category: 'score' },
    { id: 'score_5000', name: 'Legend',        description: 'Earn 5,000 points', icon: '💫', diamondReward: 100, category: 'score' },

    // Social
    { id: 'first_room',  name: 'Social Player', description: 'Play in your first room game', icon: '🤝', diamondReward: 20, category: 'social' },
    { id: 'room_winner', name: 'Champion',      description: 'Win a room game',              icon: '🏆', diamondReward: 50, category: 'social' },

    // Collection
    { id: 'fifty_diamonds',   name: 'Diamond Collector', description: 'Collect 50 diamonds total',  icon: '💎', diamondReward: 25, category: 'collection' },
    { id: 'two_hundred_diamonds', name: 'Diamond Hoarder', description: 'Collect 200 diamonds total', icon: '💰', diamondReward: 50, category: 'collection' },
];

/** Leaderboard entry */
export interface LeaderboardEntry {
    uid: string;
    displayName: string;
    territoryPoints: number;
    territoriesClaimed: number;
}

// ─── MULTIPLAYER ROOMS (each player has their own colour) ─────────────────────

/** One colour per player slot (up to 4 players). Player 1 = red, 2 = blue, 3 = green, 4 = purple. */
export const PLAYER_COLORS = [
    '#DC2626', // Player 1 — red (e.g. Wan)
    '#3B82F6', // Player 2 — blue (e.g. you)
    '#10B981', // Player 3 — green
    '#EC4899', // Player 4 — purple (pink)
] as const;

export type PlayerColor = (typeof PLAYER_COLORS)[number];

/** A player in a game room (with their assigned colour) */
export interface PlayerInRoom {
    uid: string;
    displayName: string;
    /** This player's colour — each player has their own */
    color: string;
    /** AI-generated avatar (base64 data URI), set by the player in the lobby */
    avatarUrl?: string;
}

/** Timer options the host can choose (minutes) */
export const ROOM_TIMER_OPTIONS = [5, 10, 15, 20, 30] as const;

/** Multiplayer game room (lobby) */
export interface GameRoom {
    code: string;
    hostId: string;
    status: 'waiting' | 'playing' | 'ended';
    players: PlayerInRoom[];
    /** Game duration in minutes (chosen by host) */
    timerMinutes?: number;
    /** Timestamp (ms) when the game started — used to compute remaining time */
    startedAt?: number;
}

/** Shared room game state: who claimed which territory/mission. Conquered = locked for others. */
export interface RoomGame {
    roomCode: string;
    /** territory index (string key) -> uid who claimed it (whole territory) */
    territoryClaims: Record<string, string>;
    /** "territoryIndex_missionIndex" -> uid who completed that individual tile */
    missionClaims: Record<string, string>;
}

/** Global world state: everyone sees the same claims when playing normally (no room). */
export interface WorldState {
    /** territory index (string key) -> uid who claimed it (whole territory fully done) */
    territoryClaims: Record<string, string>;
    /** "territoryIndex_missionIndex" -> uid who completed that individual tile/node */
    missionClaims: Record<string, string>;
    /** uid -> hex color (red/blue/green/purple); assigned when player first claims */
    playerColors: Record<string, string>;
    /** uid -> display name for "claimed by" labels */
    playerNames: Record<string, string>;
}

// ─── XP / LEVEL CONSTANTS ──────────────────────────────────────────

/** XP awarded per star earned */
export const XP_PER_STAR = 50;

/** Bonus XP for claiming a territory (all missions in that territory done) */
export const XP_TERRITORY_BONUS = 150;

/** Level thresholds — XP needed to reach each level */
export const LEVEL_THRESHOLDS = [
    0,      // Level 1 (start)
    200,    // Level 2
    500,    // Level 3
    1000,   // Level 4
    1800,   // Level 5
    3000,   // Level 6
];

/** Level titles */
export const LEVEL_TITLES: Record<number, string> = {
    1: 'Eco Novice',
    2: 'Green Scout',
    3: 'Earth Defender',
    4: 'Climate Guardian',
    5: 'Sustainability Hero',
    6: 'Planet Champion',
};

/** Get level from XP */
export function getLevelFromXP(xp: number): number {
    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
        if (xp >= LEVEL_THRESHOLDS[i]) return i + 1;
    }
    return 1;
}

/** Get XP needed for next level */
export function getXPForNextLevel(level: number): number {
    if (level >= LEVEL_THRESHOLDS.length) return LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
    return LEVEL_THRESHOLDS[level]; // level index = next level threshold
}

/** Get XP progress within current level (0-1) */
export function getLevelProgress(xp: number, level: number): number {
    const currentThreshold = LEVEL_THRESHOLDS[level - 1] || 0;
    const nextThreshold = getXPForNextLevel(level);
    if (nextThreshold <= currentThreshold) return 1;
    return Math.min(1, (xp - currentThreshold) / (nextThreshold - currentThreshold));
}

/** Territory definitions with level requirements */
export const TERRITORY_DEFS = [
    { name: 'Greenwood', sdgType: 'SDG 15' as SDGType, emoji: '🌲', requiredLevel: 1 },
    { name: 'Aqua Bay', sdgType: 'SDG 13' as SDGType, emoji: '🌊', requiredLevel: 1 },
    { name: 'Solar Peak', sdgType: 'SDG 13' as SDGType, emoji: '☀️', requiredLevel: 2 },
    { name: 'Urban Core', sdgType: 'SDG 11' as SDGType, emoji: '🏙️', requiredLevel: 3 },
    { name: 'Wild Haven', sdgType: 'SDG 15' as SDGType, emoji: '🦋', requiredLevel: 4 },
] as const;

// ─── DIAMOND / SHOP SYSTEM ─────────────────────────────────────────

/** Diamonds earned per star */
export const DIAMONDS_PER_STAR = 5;

/** Bonus diamonds for leveling up */
export const DIAMONDS_LEVEL_BONUS = 50;

/** Shop item definition */
export interface ShopItem {
    id: string;
    name: string;
    emoji: string;
    description: string;
    price: number;
    effect: string;
}

/** Available shop items */
export const SHOP_ITEMS: ShopItem[] = [
    {
        id: 'quiz_hint',
        name: 'Quiz Hint',
        emoji: '💡',
        description: 'Eliminates 2 wrong answers in a quiz mission, making it easier to pick the right one.',
        price: 30,
        effect: 'Removes 2 incorrect quiz options',
    },
    {
        id: 'photo_clue',
        name: 'Photo Clue',
        emoji: '🔍',
        description: 'Reveals a helpful tip about what to look for in a photo mission.',
        price: 20,
        effect: 'Shows a detailed hint for photo target',
    },
    {
        id: 'score_booster',
        name: 'Score Booster',
        emoji: '⚡',
        description: 'Doubles the points earned from your next completed mission.',
        price: 50,
        effect: '2x points on next mission',
    },
    {
        id: 'star_shield',
        name: 'Star Shield',
        emoji: '🛡️',
        description: 'Protects your star rating — wrong quiz answers won\'t count against you for one mission.',
        price: 40,
        effect: 'Next wrong answer is free',
    },
];
