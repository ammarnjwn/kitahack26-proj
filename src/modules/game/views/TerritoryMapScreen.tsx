/**
 * Territory Map Screen — Game-style map with irregular territory shapes
 * On phone: pannable ScrollView (centered); on web: static map.
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView, Modal,
    StyleSheet, Platform, Alert, ActivityIndicator, useWindowDimensions, Image,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../../modules/auth';
import { loadOrCreateGame, resetGame, subscribeToWorldState, subscribeToRoomGame, subscribeToRoom, quitRoom, recordRoomGameResult } from '../gameService';
import { GameState, Territory, TERRITORY_DEFS, LEVEL_TITLES, getLevelProgress, getXPForNextLevel, PLAYER_COLORS } from '../types';
import type { WorldState, RoomGame } from '../types';
import { useRoomOptional } from '../context/RoomContext';
import { ScreenBackground } from '../../../shared/ScreenBackground';
import MissionChallengeModal from './MissionChallengeModal';

const STORY_AVATAR_KEY = 'story_avatar';
const STORY_ONBOARDING_DONE_KEY = 'story_onboarding_done';
const STORY_CHAPTER_SEEN_PREFIX = 'story_chapter_seen_';
const STORY_JOURNAL_SHOWN_KEY = 'story_journal_shown';

/** Territory index -> level required to unlock (single-player story only) */
const TERRITORY_UNLOCK_LEVEL = [1, 2, 3, 4, 5] as const;

/** Chapter lore for each territory (single-player story) */
const CHAPTER_LORE: { title: string; lore: string }[] = [
    { title: 'Chapter 1: Greenwood', lore: 'The ancient forest has awakened. Its caretakers have grown weary. Show them you see what needs to be healed.' },
    { title: 'Chapter 2: Aqua Bay', lore: 'The waters call for guardians. Pollution creeps in unseen. Become the eyes that notice.' },
    { title: 'Chapter 3: Solar Peak', lore: 'Light and shadow hold the balance here. Every watt wasted dims the path forward.' },
    { title: 'Chapter 4: Urban Core', lore: 'The city hides its wounds beneath concrete. Urban Core needs guardians who look closer.' },
    { title: 'Chapter 5: Wild Haven', lore: 'The last refuge of nature. Its creatures have no voice — you must be their witness.' },
];

/** Journal entries: id, trigger (completedMissions | territoriesClaimed), threshold, text */
const JOURNAL_ENTRIES: { id: string; trigger: 'missions' | 'territories'; threshold: number; text: string }[] = [
    { id: 'first_mission', trigger: 'missions', threshold: 1, text: 'Today I noticed what others overlook. The first step is always seeing.' },
    { id: 'first_territory', trigger: 'territories', threshold: 1, text: 'Greenwood remembers. I have become part of its story. The map is changing.' },
    { id: 'half_map', trigger: 'territories', threshold: 3, text: 'Three territories now know my name. The Territory of Care is waking. I am not alone in this.' },
    { id: 'all_territories', trigger: 'territories', threshold: 5, text: 'All five regions have felt my presence. The journey is complete — but the work never ends. I am a guardian now.' },
];

const MAP_PAD_DEFAULT = 16;
const MAP_PAD_NARROW = 24;
const MAP_PAD = MAP_PAD_DEFAULT; // alias for any legacy/cache reference
const MAX_MAP_WIDTH = 800;

// ─── PHONE MAP SIZE (change these to fix "cut off" on phone) ─────────────────
/** Max width/height of the map box on phone (px). Increase (e.g. 320, 340) to show a bigger map. */
const PHONE_MAP_MAX = 320;
/** Min map size on narrow screens so layout stays readable on small devices. */
const PHONE_MAP_MIN = 280;
/** How much larger the pannable content is than the viewport. 1.6 = 60% extra to pan. */
const PHONE_MAP_PAN_SCALE = 2.2;
/** Width below this is treated as "phone" (pannable map, cropped viewport). Set high so all phones (SE, XR, 15 Pro Max) use the same layout. */
const NARROW_BREAKPOINT = 600;

const SDG_COLORS: Record<string, { bg: string; label: string }> = {
    'SDG 11': { bg: '#F59E0B', label: 'Cities' },
    'SDG 13': { bg: '#3B82F6', label: 'Climate' },
    'SDG 15': { bg: '#10B981', label: 'Life on Land' },
};

/** One colour per territory (by index). Used for pins and claimed state so each territory has its own colour. */
const TERRITORY_COLORS = [
    '#10B981', // 0 Greenwood
    '#3B82F6', // 1 Aqua Bay
    '#F59E0B', // 2 Solar Peak
    '#EAB308', // 3 Urban Core
    '#EC4899', // 4 Wild Haven
];

// Each territory pin - positioned precisely over the illustrated islands
const SHAPES = [
    { top: '20%', left: '22%', id: 'greenwood', color: TERRITORY_COLORS[0] },
    { top: '18%', right: '25%', id: 'aqua_bay', color: TERRITORY_COLORS[1] },
    { top: '41%', left: '42%', id: 'solar_peak', color: TERRITORY_COLORS[2] },
    { top: '62%', left: '22%', id: 'urban_core', color: TERRITORY_COLORS[3] },
    { top: '62%', right: '25%', id: 'wild_haven', color: TERRITORY_COLORS[4] },
];

const NODE_SIZE_BASE = 20; // base size at 320px map
const NODE_INNER_RATIO = 0.7; // inner = 14/20 of outer
const MAP_REF_SIZE = 320; // reference map size for node scaling
const NODE_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 }; // larger touch area on all devices
const NODE_ACTIVE_COLOR = '#FFC107';
const NODE_ACTIVE_BORDER = '#FFD54F';

// Greenwood: 15 nodes spread over the territory (each has position + node number 1-15)
const GREENWOOD_NODE_POSITIONS: { top: string; left: string; node: number }[] = [
    { top: '25%', left: '20%', node: 1 },
    { top: '20%', left: '17%', node: 2 },
    { top: '17%', left: '20%', node: 3 },
    { top: '14%', left: '30%', node: 4 },
    { top: '18%', left: '35%', node: 5 },
    { top: '12%', left: '39%', node: 6 },
    { top: '70%', left: '20%', node: 7 },
    { top: '26%', left: '15%', node: 8 },
    { top: '28%', left: '18%', node: 9 },
    { top: '22%', left: '37%', node: 10 },
    { top: '26%', left: '34%', node: 11 },
    { top: '32%', left: '18%', node: 12 },
    { top: '32%', left: '26%', node: 13 },
    { top: '70%', left: '16%', node: 14 },
    { top: '37%', left: '28%', node: 15 },
];

// Bounds for the green territory so nodes never spill into blue/orange areas (percent 0–100).
const GREENWOOD_BOUNDS = { leftMin: 10, leftMax: 45, topMin: 2, topMax: 38 };

function clampGreenwoodPosition(pos: { top: string; left: string }): { top: string; left: string } {
    const pct = (s: string) => Math.min(100, Math.max(0, parseFloat(s) || 0));
    const left = Math.min(GREENWOOD_BOUNDS.leftMax, Math.max(GREENWOOD_BOUNDS.leftMin, pct(pos.left)));
    const top = Math.min(GREENWOOD_BOUNDS.topMax, Math.max(GREENWOOD_BOUNDS.topMin, pct(pos.top)));
    return { top: `${top}%`, left: `${left}%` };
}

function clampGreenwoodEntry(entry: { top: string; left: string; node: number }) {
    return { ...clampGreenwoodPosition(entry), node: entry.node };
}

// Aqua Bay: 15 nodes on the right-side territory (blue border area)
const AQUA_BAY_NODE_POSITIONS: { top: string; left: string; node: number }[] = [
    { top: '20%', left: '52%', node: 1 },
    { top: '15%', left: '48%', node: 2 },
    { top: '26%', left: '59%', node: 3 },
    { top: '20%', left: '62%', node: 4 },
    { top: '30%', left: '62%', node: 5 },
    { top: '16%', left: '69%', node: 6 },
    { top: '25%', left: '54%', node: 7 },
    { top: '24%', left: '72%', node: 8 },
    { top: '32%', left: '68%', node: 9 },
    { top: '40%', left: '73%', node: 10 },
    { top: '36%', left: '62%', node: 11 },
    { top: '16%', left: '58%', node: 12 },
    { top: '38%', left: '68%', node: 13 },
    { top: '20%', left: '76%', node: 14 },
    { top: '30%', left: '74%', node: 15 },
];

const AQUA_BAY_BOUNDS = { leftMin:45, leftMax: 80, topMin: 10, topMax: 45 };

function clampAquaBayPosition(pos: { top: string; left: string }): { top: string; left: string } {
    const pct = (s: string) => Math.min(100, Math.max(0, parseFloat(s) || 0));
    const left = Math.min(AQUA_BAY_BOUNDS.leftMax, Math.max(AQUA_BAY_BOUNDS.leftMin, pct(pos.left)));
    const top = Math.min(AQUA_BAY_BOUNDS.topMax, Math.max(AQUA_BAY_BOUNDS.topMin, pct(pos.top)));
    return { top: `${top}%`, left: `${left}%` };
}

function clampAquaBayEntry(entry: { top: string; left: string; node: number }) {
    return { ...clampAquaBayPosition(entry), node: entry.node };
}

const SOLAR_PEAK_BORDER_COLOR = '#F59E0B';
const URBAN_CORE_BORDER_COLOR = '#EAB308';

// Solar Peak: 15 nodes spread over the center-south territory (energy / orange)
const SOLAR_PEAK_NODE_POSITIONS: { top: string; left: string; node: number }[] = [
    { top: '33%', left: '40%', node: 1 },
    { top: '33%', left: '46%', node: 2 },
    { top: '35%', left: '55%', node: 3 },
    { top: '40%', left: '40%', node: 4 },
    { top: '38%', left: '50%', node: 5 },
    { top: '44%', left: '34%', node: 6 },
    { top: '38%', left: '45%', node: 7 },
    { top: '44%', left: '55%', node: 8 },
    { top: '48%', left: '38%', node: 9 },
    { top: '55%', left: '49%', node: 10 },
    { top: '54%', left: '36%', node: 11 },
    { top: '55%', left: '44%', node: 12 },
    { top: '52%', left: '53%', node: 13 },
    { top: '38%', left: '36%', node: 14 },
    { top: '48%', left: '56%', node: 15 },
];

const SOLAR_PEAK_BOUNDS = { leftMin: 28, leftMax: 62, topMin: 32, topMax: 62 };

function clampSolarPeakPosition(pos: { top: string; left: string }): { top: string; left: string } {
    const pct = (s: string) => Math.min(100, Math.max(0, parseFloat(s) || 0));
    const left = Math.min(SOLAR_PEAK_BOUNDS.leftMax, Math.max(SOLAR_PEAK_BOUNDS.leftMin, pct(pos.left)));
    const top = Math.min(SOLAR_PEAK_BOUNDS.topMax, Math.max(SOLAR_PEAK_BOUNDS.topMin, pct(pos.top)));
    return { top: `${top}%`, left: `${left}%` };
}

function clampSolarPeakEntry(entry: { top: string; left: string; node: number }) {
    return { ...clampSolarPeakPosition(entry), node: entry.node };
}

// Urban Core: 15 nodes spread over the bottom-left territory (cities / yellow)
const URBAN_CORE_NODE_POSITIONS: { top: string; left: string; node: number }[] = [
    { top: '48%', left: '13%', node: 1 },
    { top: '50%', left: '23%', node: 2 },
    { top: '50%', left: '17%', node: 3 },
    { top: '54%', left: '27%', node: 4 },
    { top: '56%', left: '20%', node: 5 },
    { top: '58%', left: '29%', node: 6 },
    { top: '61%', left: '18%', node: 7 },
    { top: '66%', left: '17%', node: 8 },
    { top: '63%', left: '22%', node: 9 },
    { top: '64%', left: '37%', node: 10 },
    { top: '69%', left: '20%', node: 11 },
    { top: '71%', left: '38%', node: 12 },
    { top: '66%', left: '33%', node: 13 },
    { top: '75%', left: '42%', node: 14 },
    { top: '74%', left: '33%', node: 15 },
];

const URBAN_CORE_BOUNDS = { leftMin: 8, leftMax: 44, topMin: 50, topMax: 80 };

function clampUrbanCorePosition(pos: { top: string; left: string }): { top: string; left: string } {
    const pct = (s: string) => Math.min(100, Math.max(0, parseFloat(s) || 0));
    const left = Math.min(URBAN_CORE_BOUNDS.leftMax, Math.max(URBAN_CORE_BOUNDS.leftMin, pct(pos.left)));
    const top = Math.min(URBAN_CORE_BOUNDS.topMax, Math.max(URBAN_CORE_BOUNDS.topMin, pct(pos.top)));
    return { top: `${top}%`, left: `${left}%` };
}

function clampUrbanCoreEntry(entry: { top: string; left: string; node: number }) {
    return { ...clampUrbanCorePosition(entry), node: entry.node };
}

// Wild Haven: 15 nodes spread over the bottom-right territory (nature / pink)
const WILD_HAVEN_NODE_POSITIONS: { top: string; left: string; node: number }[] = [
    { top: '55%', left: '63%', node: 1 },
    { top: '50%', left: '66%', node: 2 },
    { top: '53%', left: '72%', node: 3 },
    { top: '60%', left: '54%', node: 4 },
    { top: '58%', left: '70%', node: 5 },
    { top: '65%', left: '50%', node: 6 },
    { top: '65%', left: '62%', node: 7 },
    { top: '65%', left: '74%', node: 8 },
    { top: '70%', left: '52%', node: 9 },
    { top: '70%', left: '58%', node: 10 },
    { top: '75%', left: '50%', node: 11 },
    { top: '75%', left: '58%', node: 12 },
    { top: '75%', left: '72%', node: 13 },
    { top: '58%', left: '60%', node: 14 },
    { top: '72%', left: '76%', node: 15 },
];

const WILD_HAVEN_BOUNDS = { leftMin: 46, leftMax: 92, topMin: 50, topMax: 82 };
const WILD_HAVEN_BORDER_COLOR = '#EC4899';

function clampWildHavenPosition(pos: { top: string; left: string }): { top: string; left: string } {
    const pct = (s: string) => Math.min(100, Math.max(0, parseFloat(s) || 0));
    const left = Math.min(WILD_HAVEN_BOUNDS.leftMax, Math.max(WILD_HAVEN_BOUNDS.leftMin, pct(pos.left)));
    const top = Math.min(WILD_HAVEN_BOUNDS.topMax, Math.max(WILD_HAVEN_BOUNDS.topMin, pct(pos.top)));
    return { top: `${top}%`, left: `${left}%` };
}

function clampWildHavenEntry(entry: { top: string; left: string; node: number }) {
    return { ...clampWildHavenPosition(entry), node: entry.node };
}

export default function TerritoryMapScreen() {
    const { width: SW } = useWindowDimensions();
    const isNarrow = SW < NARROW_BREAKPOINT;
    const mapPad = isNarrow ? MAP_PAD_NARROW : MAP_PAD_DEFAULT;
    const availableWidth = SW - mapPad * 2;
    const MAP_W = isNarrow
        ? Math.max(PHONE_MAP_MIN, Math.min(availableWidth, PHONE_MAP_MAX))
        : Math.min(availableWidth, MAX_MAP_WIDTH);
    const mapContentSize = isNarrow ? MAP_W * PHONE_MAP_PAN_SCALE : MAP_W;
    const mapScrollRef = useRef<ScrollView>(null);

    // Scale node/tile size with viewport (what user sees), not full map content
    // On narrow devices the map is pannable — user sees MAP_W at a time
    const viewportSize = MAP_W;
    const nodeSize = Math.round(Math.max(14, Math.min(26, viewportSize * (NODE_SIZE_BASE / MAP_REF_SIZE))));
    const nodeInner = Math.round(nodeSize * NODE_INNER_RATIO);
    const nodeDims = {
        circle: { width: nodeSize, height: nodeSize, borderRadius: nodeSize / 2 },
        inner: { width: nodeInner, height: nodeInner, borderRadius: nodeInner / 2 },
        depth: { borderBottomLeftRadius: nodeSize / 2, borderBottomRightRadius: nodeSize / 2 },
        absolute: { width: nodeSize, minHeight: nodeSize + 10 },
        icon: { fontSize: Math.max(8, Math.min(12, Math.round(nodeSize * 0.5))) },
        number: { fontSize: Math.max(6, Math.min(10, Math.round(nodeSize * 0.4))) },
    };

    useEffect(() => {
        if (!isNarrow || mapContentSize <= MAP_W) return;
        const offset = (mapContentSize - MAP_W) / 2;
        const t = setTimeout(() => {
            mapScrollRef.current?.scrollTo({ x: offset, y: offset, animated: false });
        }, 50);
        return () => clearTimeout(t);
    }, [isNarrow, MAP_W, mapContentSize]);

    const { user } = useAuth();
    const params = useLocalSearchParams<{ mode?: string }>();
    const isSinglePlayer = params.mode === 'story';
    const roomCtx = useRoomOptional();
    const roomCode = isSinglePlayer ? null : (roomCtx?.roomCode ?? null);
    const room = roomCtx?.room ?? null;
    const isRoomMode = !!roomCode && !isSinglePlayer;

    const [game, setGame] = useState<GameState | null>(null);
    const [worldState, setWorldState] = useState<WorldState | null>(null);
    const [roomGame, setRoomGame] = useState<RoomGame | null>(null);
    const roomGameRef = useRef<RoomGame | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedTerritoryIndex, setSelectedTerritoryIndex] = useState<number | null>(null);
    const [selectedMissionIndex, setSelectedMissionIndex] = useState<number | null>(null);
    const [storyAvatarUrl, setStoryAvatarUrl] = useState<string | null>(null);
    const [chapterModalTerritoryIdx, setChapterModalTerritoryIdx] = useState<number | null>(null);
    const pendingChapterActionRef = useRef<{ type: 'territory'; index: number } | { type: 'node'; territoryIdx: number; missionIdx: number } | null>(null);
    const [journalEntry, setJournalEntry] = useState<typeof JOURNAL_ENTRIES[0] | null>(null);

    const loadGame = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try { setGame(await loadOrCreateGame(user.uid)); }
        catch (e: any) { Alert.alert('Error', e.message || 'Failed to load game'); }
        setLoading(false);
    };

    useFocusEffect(useCallback(() => { loadGame(); }, [user?.uid]));

    // Load story avatar when in single-player mode
    useEffect(() => {
        if (!isSinglePlayer) return;
        AsyncStorage.getItem(STORY_AVATAR_KEY).then((v) => setStoryAvatarUrl(v));
    }, [isSinglePlayer]);

    // Journal check: when game updates in single-player (and no mission modal open), show journal if trigger met
    useEffect(() => {
        if (!isSinglePlayer || !game || journalEntry || selectedMissionIndex !== null) return;
        const completedMissions = game.territories.reduce((s, t) => s + t.missions.filter(m => m.completed).length, 0);
        const territoriesClaimed = game.territoriesClaimed ?? 0;
        AsyncStorage.getItem(STORY_JOURNAL_SHOWN_KEY).then((raw) => {
            const shown = new Set<string>((raw ? JSON.parse(raw) : []) as string[]);
            for (const entry of JOURNAL_ENTRIES) {
                if (shown.has(entry.id)) continue;
                const value = entry.trigger === 'missions' ? completedMissions : territoriesClaimed;
                if (value >= entry.threshold) {
                    setJournalEntry(entry);
                    shown.add(entry.id);
                    AsyncStorage.setItem(STORY_JOURNAL_SHOWN_KEY, JSON.stringify([...shown]));
                    break;
                }
            }
        });
    }, [isSinglePlayer, game?.territories, game?.territoriesClaimed, journalEntry, selectedMissionIndex]);

    // Room mode: subscribe to room game state; Normal: subscribe to global world; Single-player: no shared claims
    useEffect(() => {
        roomGameRef.current = roomGame;
    }, [roomGame]);
    useEffect(() => {
        if (roomCode) {
            const unsub = subscribeToRoomGame(roomCode, (g) => { roomGameRef.current = g; setRoomGame(g); });
            return () => unsub();
        } else {
            setRoomGame(null);
            if (isSinglePlayer) {
                setWorldState(null); // Single-player: no shared claims, progress is local only
                return;
            }
            const unsub = subscribeToWorldState(setWorldState);
            return () => unsub();
        }
    }, [roomCode, isSinglePlayer]);

    // Room mode: watch for room ending (< 2 players or status = ended) + read timer
    const [roomData, setRoomData] = useState<import('../types').GameRoom | null>(null);
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const timerEndedRef = useRef(false);

    // Winner modal state
    type WinnerEntry = { uid: string; displayName: string; color: string; avatarUrl?: string; tiles: number; score: number };
    const [showWinnerModal, setShowWinnerModal] = useState(false);
    const [winnerRankings, setWinnerRankings] = useState<WinnerEntry[]>([]);

    const computeRankings = (roomOverride?: import('../types').GameRoom | null): WinnerEntry[] => {
        const roomToUse = roomOverride ?? roomData ?? room;
        const players = roomToUse?.players || [];
        const claimsSource = isRoomMode ? (roomGameRef.current ?? roomGame) : worldState;
        const claims = claimsSource?.missionClaims || {};
        return players.map(p => {
            const tiles = Object.values(claims).filter(uid => uid === p.uid).length;
            return { uid: p.uid, displayName: p.displayName, color: p.color, avatarUrl: p.avatarUrl, tiles, score: tiles * 100 };
        }).sort((a, b) => b.score - a.score);
    };

    const triggerGameOver = (reason: 'timeout' | 'ended', roomOverride?: import('../types').GameRoom | null) => {
        if (timerEndedRef.current) return;
        timerEndedRef.current = true;
        if (reason === 'timeout') {
            quitRoom(roomCode!, user!.uid).catch(() => {});
            roomCtx?.leaveRoom();
            router.replace('/(tabs)');
            return;
        }
        const rankings = computeRankings(roomOverride);
        setWinnerRankings(rankings);
        setShowWinnerModal(true);
        if (user?.uid) {
            const won = rankings.length > 0 && rankings[0].uid === user.uid && rankings[0].score > 0;
            recordRoomGameResult(user.uid, won).catch(() => {});
        }
    };

    const dismissWinnerModal = () => {
        setShowWinnerModal(false);
        roomCtx?.leaveRoom();
        router.replace('/(tabs)');
    };

    // Auto-dismiss winner modal after 6 seconds
    useEffect(() => {
        if (!showWinnerModal) return;
        const t = setTimeout(dismissWinnerModal, 6000);
        return () => clearTimeout(t);
    }, [showWinnerModal]);

    useEffect(() => {
        if (!roomCode) { setRoomData(null); return; }
        const unsub = subscribeToRoom(roomCode, (r) => {
            setRoomData(r);
            if (r.status === 'ended' || (r.status === 'playing' && r.players.length < 2)) {
                triggerGameOver('ended', r);
            }
        });
        return () => unsub();
    }, [roomCode]);

    // Countdown timer
    useEffect(() => {
        if (!isRoomMode || !roomData?.startedAt || !roomData?.timerMinutes) {
            setTimeLeft(null);
            return;
        }
        const endTime = roomData.startedAt + roomData.timerMinutes * 60 * 1000;
        const tick = () => {
            const remaining = Math.max(0, endTime - Date.now());
            setTimeLeft(remaining);
            if (remaining <= 0) {
                triggerGameOver('timeout');
            }
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [isRoomMode, roomData?.startedAt, roomData?.timerMinutes]);

    const executePendingChapterAction = () => {
        const pending = pendingChapterActionRef.current;
        pendingChapterActionRef.current = null;
        if (!pending) return;
        if (pending.type === 'territory') {
            setSelectedTerritoryIndex(pending.index);
            setSelectedMissionIndex(null);
        } else {
            setSelectedTerritoryIndex(pending.territoryIdx);
            setSelectedMissionIndex(pending.missionIdx);
        }
    };

    const handleChapterDismiss = async () => {
        const idx = chapterModalTerritoryIdx;
        setChapterModalTerritoryIdx(null);
        if (idx != null) {
            await AsyncStorage.setItem(STORY_CHAPTER_SEEN_PREFIX + idx, '1');
        }
        executePendingChapterAction();
    };

    const handleTerritoryTap = (territory: Territory, index: number) => {
        if (isTerritoryLocked(index)) {
            const reqLevel = TERRITORY_UNLOCK_LEVEL[index] ?? 1;
            Alert.alert('Locked', `Reach Level ${reqLevel} to unlock ${territory.name}.`);
            return;
        }
        if (isTerritoryClaimedByOther(index)) {
            const uid = getClaimedByUid(index);
            const name = getPlayerName(uid ?? '');
            Alert.alert('Already claimed', `${name} has conquered this territory. You can't take it back.`);
            return;
        }
        if (territory.status === 'claimed') {
            Alert.alert('✅ Already Claimed!', `You've conquered ${territory.name}!`);
            return;
        }
        if (isSinglePlayer) {
            AsyncStorage.getItem(STORY_CHAPTER_SEEN_PREFIX + index).then((seen) => {
                if (!seen) {
                    pendingChapterActionRef.current = { type: 'territory', index };
                    setChapterModalTerritoryIdx(index);
                } else {
                    setSelectedTerritoryIndex(index);
                    setSelectedMissionIndex(null);
                }
            });
        } else {
            setSelectedTerritoryIndex(index);
            setSelectedMissionIndex(null);
        }
    };

    const handleNodeTap = (territoryIdx: number, missionIdx: number) => {
        if (isTerritoryLocked(territoryIdx)) {
            const t = game?.territories[territoryIdx];
            const reqLevel = TERRITORY_UNLOCK_LEVEL[territoryIdx] ?? 1;
            Alert.alert('Locked', `Reach Level ${reqLevel} to unlock ${t?.name ?? 'this territory'}.`);
            return;
        }
        if (isTerritoryClaimedByOther(territoryIdx)) {
            const uid = getClaimedByUid(territoryIdx);
            const name = getPlayerName(uid ?? '');
            Alert.alert('Territory claimed', `${name} has conquered this territory. Missions are locked.`);
            return;
        }
        if (isMissionClaimedByOther(territoryIdx, missionIdx)) {
            const uid = getMissionClaimedByUid(territoryIdx, missionIdx);
            const name = getPlayerName(uid ?? '');
            Alert.alert('Tile claimed', `${name} has already completed this tile. You can't redo it.`);
            return;
        }
        const t = game!.territories[territoryIdx];
        const m = t.missions[missionIdx];
        if (m.completed) { Alert.alert('✅ Done!', `You completed this level.`); return; }
        if (isSinglePlayer) {
            AsyncStorage.getItem(STORY_CHAPTER_SEEN_PREFIX + territoryIdx).then((seen) => {
                if (!seen) {
                    pendingChapterActionRef.current = { type: 'node', territoryIdx, missionIdx };
                    setChapterModalTerritoryIdx(territoryIdx);
                } else {
                    setSelectedTerritoryIndex(territoryIdx);
                    setSelectedMissionIndex(missionIdx);
                }
            });
        } else {
            setSelectedTerritoryIndex(territoryIdx);
            setSelectedMissionIndex(missionIdx);
        }
    };

    const handleBack = () => {
        if (isRoomMode) {
            Alert.alert('Quit Room?', 'You will leave this room game. If fewer than 2 players remain, the game ends for everyone.', [
                { text: 'Stay', style: 'cancel' },
                {
                    text: 'Quit', style: 'destructive', onPress: async () => {
                        try { await quitRoom(roomCode!, user!.uid); } catch {}
                        roomCtx?.leaveRoom();
                        router.replace('/(tabs)');
                    }
                },
            ]);
            return;
        }
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)');
    };

    const handleReset = () => {
        Alert.alert('Reset Game?', 'This will erase all progress.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Reset', style: 'destructive', onPress: async () => {
                    setLoading(true);
                    try { setGame(await resetGame(user!.uid)); }
                    catch (e: any) { Alert.alert('Error', e.message); }
                    setLoading(false);
                }
            },
        ]);
    };

    const handleResetStory = async () => {
        await AsyncStorage.multiRemove([
            STORY_AVATAR_KEY,
            STORY_ONBOARDING_DONE_KEY,
            STORY_JOURNAL_SHOWN_KEY,
            ...Array.from({ length: 5 }, (_, i) => STORY_CHAPTER_SEEN_PREFIX + i),
        ]);
        setStoryAvatarUrl(null);
        router.replace('/story');
    };

    if (loading || !game) {
        return (
            <ScreenBackground>
                <View style={styles.loadingCenter}>
                    <ActivityIndicator color="#FFC107" size="large" />
                    <Text style={styles.loadingText}>Loading map...</Text>
                </View>
            </ScreenBackground>
        );
    }

    const completedMissions = game.territories.reduce(
        (s, t) => s + t.missions.filter(m => m.completed).length, 0,
    );
    const totalMissions = game.territories.reduce((s, t) => s + t.missions.length, 0);
    const allClaimed = game.territories.every(t => t.status === 'claimed');

    /** In room mode: use room's player color. Global: from world state. Single-player: fixed color. */
    const myColor = isRoomMode
        ? (room?.players.find(p => p.uid === user?.uid)?.color ?? PLAYER_COLORS[0])
        : (isSinglePlayer ? PLAYER_COLORS[0] : (worldState?.playerColors?.[user?.uid ?? ''] ?? PLAYER_COLORS[0]));

    /** Resolve who claimed a territory / mission — room/world; single-player has no shared claims */
    const claimSource = isSinglePlayer ? null : (isRoomMode ? roomGame : worldState);
    const getClaimedByUid = (territoryIndex: number) => claimSource?.territoryClaims?.[String(territoryIndex)];
    const isTerritoryClaimedByOther = (i: number) => {
        const u = getClaimedByUid(i);
        return !!u && u !== user?.uid;
    };
    const getPlayerColor = (uid: string) => {
        if (isRoomMode) return room?.players.find(p => p.uid === uid)?.color ?? null;
        return worldState?.playerColors?.[uid] ?? null;
    };
    const getPlayerName = (uid: string) => {
        if (isRoomMode) return room?.players.find(p => p.uid === uid)?.displayName ?? 'Another player';
        return worldState?.playerNames?.[uid] ?? 'Another player';
    };
    const getPlayerAvatar = (uid: string): string | undefined => {
        if (isRoomMode) return room?.players.find(p => p.uid === uid)?.avatarUrl;
        return undefined;
    };
    const getTerritoryClaimColor = (i: number) => {
        const u = getClaimedByUid(i);
        if (!u) return null;
        return getPlayerColor(u);
    };

    const getMissionClaimedByUid = (tIdx: number, mIdx: number) => claimSource?.missionClaims?.[`${tIdx}_${mIdx}`];
    const isMissionClaimedByOther = (tIdx: number, mIdx: number) => {
        const u = getMissionClaimedByUid(tIdx, mIdx);
        return !!u && u !== user?.uid;
    };
    const getMissionClaimColor = (tIdx: number, mIdx: number) => {
        const u = getMissionClaimedByUid(tIdx, mIdx);
        if (!u) return null;
        return getPlayerColor(u);
    };

    const playerLevel = game.level || 1;

    /** Single-player only: territory locked until player reaches required level */
    const isTerritoryLocked = (territoryIdx: number) =>
        isSinglePlayer && (playerLevel < (TERRITORY_UNLOCK_LEVEL[territoryIdx] ?? 99));

    const getFill = (t: Territory, idx: number) => {
        if (isTerritoryLocked(idx)) return { bg: 'rgba(80,80,80,0.15)', border: 'rgba(255,255,255,0.08)', shadow: 'transparent' };
        const claimColor = getTerritoryClaimColor(idx);
        if (claimColor) return { bg: claimColor + '30', border: claimColor, shadow: claimColor };
        const bg = TERRITORY_COLORS[idx] ?? TERRITORY_COLORS[0];
        if (t.status === 'claimed') return { bg: myColor + '30', border: myColor, shadow: myColor };
        if (t.status === 'in_progress') return { bg: bg + '12', border: bg + '60', shadow: 'transparent' };
        return { bg: 'rgba(255,255,255,0.03)', border: 'rgba(255,255,255,0.10)', shadow: 'transparent' };
    };

    return (
        <ScreenBackground>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={[styles.content, { paddingHorizontal: mapPad, maxWidth: MAX_MAP_WIDTH + mapPad * 2 }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.headerBtn} onPress={handleBack}>
                            <Text style={styles.backArrow}>‹</Text>
                        </TouchableOpacity>
                        <View style={[styles.headerCenter, isSinglePlayer && styles.headerCenterSinglePlayer]}>
                            {isSinglePlayer && storyAvatarUrl && (
                                <Image source={{ uri: storyAvatarUrl }} style={styles.storyAvatar} />
                            )}
                            <View style={styles.headerTitleWrap}>
                                <Text style={styles.headerTitle} numberOfLines={1}>
                                    {isRoomMode ? `🏠 Room ${roomCode}` : isSinglePlayer ? '📖 Your Story' : '🗺️ Territory Map'}
                                </Text>
                                {isSinglePlayer && (
                                    <TouchableOpacity onPress={handleResetStory} style={styles.changeCharacterLink}>
                                        <Text style={styles.changeCharacterLinkText}>Change character</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                            {isRoomMode && timeLeft != null && (
                                <Text style={{
                                    color: timeLeft < 60000 ? '#ef4444' : timeLeft < 120000 ? '#f59e0b' : '#10b981',
                                    fontSize: 14, fontWeight: '800', marginTop: 2,
                                }}>
                                    ⏱ {Math.floor(timeLeft / 60000)}:{String(Math.floor((timeLeft % 60000) / 1000)).padStart(2, '0')}
                                </Text>
                            )}
                        </View>
                        {isRoomMode ? (
                            <TouchableOpacity style={[styles.headerBtn, { backgroundColor: 'rgba(239,68,68,0.15)', borderColor: 'rgba(239,68,68,0.3)' }]} onPress={handleBack}>
                                <Text style={{ color: '#ef4444', fontSize: 13, fontWeight: '800' }}>Quit</Text>
                            </TouchableOpacity>
                        ) : isSinglePlayer ? (
                            <TouchableOpacity style={styles.headerBtn} onPress={handleReset}>
                                <Text style={styles.resetIcon}>↻</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.headerBtn} onPress={handleReset}>
                                <Text style={styles.resetIcon}>↻</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {isRoomMode && room ? (() => {
                        const claims = claimSource?.missionClaims || {};
                        const playerScores = room.players.map(p => {
                            const tiles = Object.values(claims).filter(uid => uid === p.uid).length;
                            return { ...p, tiles, score: tiles * 100 };
                        }).sort((a, b) => b.score - a.score);
                        return (
                            <View style={styles.roomPlayersBar}>
                                {playerScores.map((p, idx) => {
                                    const isMe = p.uid === user?.uid;
                                    return (
                                        <View key={p.uid} style={[styles.roomPlayerCard, isMe && { borderColor: p.color + '60', backgroundColor: p.color + '12' }]}>
                                            {p.avatarUrl ? (
                                                <Image source={{ uri: p.avatarUrl }} style={[styles.roomPlayerAvatar, { borderColor: p.color }]} />
                                            ) : (
                                                <View style={[styles.roomPlayerAvatarFallback, { backgroundColor: p.color + '30', borderColor: p.color }]}>
                                                    <Text style={styles.roomPlayerInitial}>{p.displayName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                                </View>
                                            )}
                                            <Text style={[styles.roomPlayerName, { color: isMe ? p.color : '#fff' }]} numberOfLines={1}>
                                                {p.displayName?.split(' ')[0] || 'Player'}
                                            </Text>
                                            <Text style={[styles.roomPlayerScore, { color: p.color }]}>{p.score}</Text>
                                            <Text style={styles.roomPlayerTiles}>{p.tiles} tiles</Text>
                                            {idx === 0 && playerScores.length > 1 && p.score > 0 && (
                                                <Text style={styles.roomPlayerLeader}>👑</Text>
                                            )}
                                        </View>
                                    );
                                })}
                            </View>
                        );
                    })() : (
                        <>
                            {/* Score Bar — 2x2 grid on narrow (phone), single row on wide */}
                            <View style={[styles.scoreBar, isNarrow && styles.scoreBarNarrow]}>
                                {isNarrow ? (
                                    <>
                                        <View style={styles.scoreRowNarrow}>
                                            <View style={styles.scoreItem}>
                                                <Text style={styles.scoreEmoji}>⭐</Text>
                                                <Text style={styles.scoreValue}>{game.totalScore}</Text>
                                                <Text style={styles.scoreLabel}>Points</Text>
                                            </View>
                                            <View style={styles.scoreItem}>
                                                <Text style={styles.scoreEmoji}>🏴</Text>
                                                <Text style={styles.scoreValue}>{game.territoriesClaimed}/5</Text>
                                                <Text style={styles.scoreLabel}>Territories</Text>
                                            </View>
                                        </View>
                                        <View style={styles.scoreRowNarrow}>
                                            <View style={styles.scoreItem}>
                                                <Text style={styles.scoreEmoji}>✅</Text>
                                                <Text style={styles.scoreValue}>{completedMissions}/{totalMissions}</Text>
                                                <Text style={styles.scoreLabel}>Missions</Text>
                                            </View>
                                            <View style={styles.scoreItem}>
                                                <Text style={styles.scoreEmoji}>💎</Text>
                                                <Text style={styles.scoreValue}>{game.diamonds || 0}</Text>
                                                <Text style={styles.scoreLabel}>Diamonds</Text>
                                            </View>
                                        </View>
                                    </>
                                ) : (
                                    <>
                                        <View style={styles.scoreItem}>
                                            <Text style={styles.scoreEmoji}>⭐</Text>
                                            <Text style={styles.scoreValue}>{game.totalScore}</Text>
                                            <Text style={styles.scoreLabel}>Points</Text>
                                        </View>
                                        <View style={styles.scoreDivider} />
                                        <View style={styles.scoreItem}>
                                            <Text style={styles.scoreEmoji}>🏴</Text>
                                            <Text style={styles.scoreValue}>{game.territoriesClaimed}/5</Text>
                                            <Text style={styles.scoreLabel}>Territories</Text>
                                        </View>
                                        <View style={styles.scoreDivider} />
                                        <View style={styles.scoreItem}>
                                            <Text style={styles.scoreEmoji}>✅</Text>
                                            <Text style={styles.scoreValue}>{completedMissions}/{totalMissions}</Text>
                                            <Text style={styles.scoreLabel}>Missions</Text>
                                        </View>
                                        <View style={styles.scoreDivider} />
                                        <View style={styles.scoreItem}>
                                            <Text style={styles.scoreEmoji}>💎</Text>
                                            <Text style={styles.scoreValue}>{game.diamonds || 0}</Text>
                                            <Text style={styles.scoreLabel}>Diamonds</Text>
                                        </View>
                                    </>
                                )}
                            </View>

                            {/* XP / Level Bar */}
                            <View style={styles.xpBar}>
                                <View style={styles.xpHeader}>
                                    <View style={styles.levelBadge}>
                                        <Text style={styles.levelBadgeText}>Lv.{playerLevel}</Text>
                                    </View>
                                    <Text style={styles.xpLevelTitle}>{LEVEL_TITLES[playerLevel] || 'Explorer'}</Text>
                                    <Text style={styles.xpText}>{game.xp || 0} / {getXPForNextLevel(playerLevel)} XP</Text>
                                </View>
                                <View style={styles.xpTrack}>
                                    <View style={[styles.xpFill, {
                                        width: `${getLevelProgress(game.xp || 0, playerLevel) * 100}%` as `${number}%`,
                                    }]} />
                                </View>
                            </View>
                        </>
                    )}

                    {/* Victory */}
                    {allClaimed && (
                        <View style={styles.victoryBanner}>
                            <Text style={styles.victoryEmoji}>🏆</Text>
                            <Text style={styles.victoryText}>All Territories Claimed!</Text>
                            <Text style={styles.victoryScore}>Final Score: {game.totalScore} pts</Text>
                        </View>
                    )}

                    {/* ═══ MAP ═══ — on phone: pannable ScrollView (centered); on web: static */}
                    <View style={styles.mapWrap}>
                        {isNarrow ? (
                            <ScrollView
                                ref={mapScrollRef}
                                style={[styles.mapFrame, styles.mapScrollViewport, { width: MAP_W, height: MAP_W }]}
                                contentContainerStyle={{ width: mapContentSize, height: mapContentSize }}
                                showsHorizontalScrollIndicator={false}
                                showsVerticalScrollIndicator={false}
                                bounces={true}
                                directionalLockEnabled={false}
                                minimumZoomScale={1}
                                maximumZoomScale={3}
                                centerContent={true}
                                scrollEventThrottle={16}
                            >
                                <View style={[styles.mapFrameInner, { width: mapContentSize, height: mapContentSize }]}>
                                    <Image
                                        source={require('../../../../assets/images/territory_map.png')}
                                        style={StyleSheet.absoluteFill}
                                        resizeMode="stretch"
                                    />
                                    {game.territories.map((t, i) => {
                                        const pin = SHAPES[i];
                                        const territoryColor = TERRITORY_COLORS[i] ?? TERRITORY_COLORS[0];
                                        const isClaimed = t.status === 'claimed';
                                        const isProgress = t.status === 'in_progress';
                                        const locked = isTerritoryLocked(i);
                                        return (
                                            <View key={t.id} style={[styles.pinContainer, { top: pin.top as any, left: pin.left as any, right: pin.right as any }]}>
                                                {!locked && getClaimedByUid(i) === user?.uid && (
                                                    <View style={styles.turfBadge}>
                                                        <Text style={styles.turfBadgeText}>👑 YOUR TURF</Text>
                                                    </View>
                                                )}
                                                <TouchableOpacity activeOpacity={0.7} onPress={() => handleTerritoryTap(t, i)}>
                                                    <View style={[styles.pinCircle, locked && styles.pinLocked, {
                                                        borderColor: locked ? 'rgba(255,255,255,0.15)' : (getTerritoryClaimColor(i) ?? (isClaimed ? myColor : territoryColor)),
                                                        backgroundColor: locked ? 'rgba(60,60,60,0.6)' : (getTerritoryClaimColor(i) ?? (isClaimed ? myColor : 'rgba(15,23,42,0.8)')),
                                                    }]}>
                                                        <Text style={[styles.pinEmoji, locked && { opacity: 0.5 }]}>{locked ? '🔒' : t.emoji}</Text>
                                                        {!locked && isProgress && <View style={[styles.pulseCircle, { borderColor: territoryColor }]} />}
                                                    </View>
                                                </TouchableOpacity>
                                                {i > 4 && (
                                                    <View style={styles.territoryTiles}>
                                                        {t.missions.map((m, mi) => {
                                                            const otherTerritory = isTerritoryClaimedByOther(i);
                                                            const otherMission = isMissionClaimedByOther(i, mi);
                                                            const done = m.completed || otherTerritory || otherMission;
                                                            const tileColor = (otherTerritory || otherMission) ? (getMissionClaimColor(i, mi) ?? getTerritoryClaimColor(i) ?? myColor) : myColor;
                                                            return (
                                                                <TouchableOpacity key={mi} onPress={() => handleNodeTap(i, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={styles.nodeWrap}>
                                                                    <View style={[styles.nodeCircle, styles.nodeInline, nodeDims.circle, done && { backgroundColor: tileColor, borderColor: tileColor }, !done && { borderColor: NODE_ACTIVE_BORDER }]}>
                                                                        <View style={[styles.nodeDepth, nodeDims.depth, done && { backgroundColor: tileColor, opacity: 0.6 }, !done && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                                        <View style={[styles.nodeInner, done && { backgroundColor: tileColor }, !done && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                                            <Text style={[styles.nodeIcon, nodeDims.icon]}>{done ? '✓' : '📷'}</Text>
                                                                        </View>
                                                                    </View>
                                                                </TouchableOpacity>
                                                            );
                                                        })}
                                                    </View>
                                                )}
                                                <View style={styles.pinLabel}>
                                                    <Text style={[styles.pinName, locked && { color: 'rgba(255,255,255,0.4)' }, (getClaimedByUid(i) === user?.uid) && !locked && { color: myColor }]}>{t.name}</Text>
                                                    {locked && <Text style={styles.lockedHint}>Level {TERRITORY_UNLOCK_LEVEL[i]} to unlock</Text>}
                                                    {!locked && !getClaimedByUid(i) && !isClaimed && <Text style={styles.competitiveHint}>Take this turf!</Text>}
                                                    {getClaimedByUid(i) && getClaimedByUid(i) !== user?.uid && (
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                            {getPlayerAvatar(getClaimedByUid(i)!) && (
                                                                <Image source={{ uri: getPlayerAvatar(getClaimedByUid(i)!) }} style={{ width: 16, height: 16, borderRadius: 8 }} />
                                                            )}
                                                            <Text style={[styles.competitiveHint, { color: getTerritoryClaimColor(i) ?? undefined }]}>Claimed</Text>
                                                        </View>
                                                    )}
                                                </View>
                                            </View>
                                        );
                                    })}
                                    {/* Greenwood: 15 nodes spread over the territory */}
                                    {game.territories[0]?.missions.map((m, mi) => {
                                        const raw = GREENWOOD_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left } = clampGreenwoodEntry(raw);
                                        const locked = isTerritoryLocked(0);
                                        const otherTerritory = isTerritoryClaimedByOther(0);
                                        const otherMission = isMissionClaimedByOther(0, mi);
                                        const isCompleted = m.completed || otherTerritory || otherMission;
                                        const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(0, mi) ?? getTerritoryClaimColor(0) ?? myColor) : myColor;
                                        return (
                                            <TouchableOpacity
                                                key={`gw-${mi}`}
                                                onPress={() => handleNodeTap(0, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    locked && styles.nodeLocked,
                                                    !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                    <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                        <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* Aqua Bay: 15 nodes spread over the territory */}
                                    {game.territories[1]?.missions.map((m, mi) => {
                                        const raw = AQUA_BAY_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left } = clampAquaBayEntry(raw);
                                        const locked = isTerritoryLocked(1);
                                        const otherTerritory = isTerritoryClaimedByOther(1);
                                        const otherMission = isMissionClaimedByOther(1, mi);
                                        const isCompleted = m.completed || otherTerritory || otherMission;
                                        const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(1, mi) ?? getTerritoryClaimColor(1) ?? myColor) : myColor;
                                        return (
                                            <TouchableOpacity
                                                key={`ab-${mi}`}
                                                onPress={() => handleNodeTap(1, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    locked && styles.nodeLocked,
                                                    !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                    <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                        <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* Solar Peak: 15 nodes spread over the territory */}
                                    {game.territories[2]?.missions.map((m, mi) => {
                                        const raw = SOLAR_PEAK_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left } = clampSolarPeakEntry(raw);
                                        const locked = isTerritoryLocked(2);
                                        const otherTerritory = isTerritoryClaimedByOther(2);
                                        const otherMission = isMissionClaimedByOther(2, mi);
                                        const isCompleted = m.completed || otherTerritory || otherMission;
                                        const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(2, mi) ?? getTerritoryClaimColor(2) ?? myColor) : myColor;
                                        return (
                                            <TouchableOpacity
                                                key={`sp-${mi}`}
                                                onPress={() => handleNodeTap(2, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    locked && styles.nodeLocked,
                                                    !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                    <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                        <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* Urban Core: 15 nodes spread over the territory */}
                                    {game.territories[3]?.missions.map((m, mi) => {
                                        const raw = URBAN_CORE_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left } = clampUrbanCoreEntry(raw);
                                        const locked = isTerritoryLocked(3);
                                        const otherTerritory = isTerritoryClaimedByOther(3);
                                        const otherMission = isMissionClaimedByOther(3, mi);
                                        const isCompleted = m.completed || otherTerritory || otherMission;
                                        const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(3, mi) ?? getTerritoryClaimColor(3) ?? myColor) : myColor;
                                        return (
                                            <TouchableOpacity
                                                key={`uc-${mi}`}
                                                onPress={() => handleNodeTap(3, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    locked && styles.nodeLocked,
                                                    !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                    <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                        <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* Wild Haven: 15 nodes spread over the territory */}
                                    {game.territories[4]?.missions.map((m, mi) => {
                                        const raw = WILD_HAVEN_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left } = clampWildHavenEntry(raw);
                                        const locked = isTerritoryLocked(4);
                                        const otherTerritory = isTerritoryClaimedByOther(4);
                                        const otherMission = isMissionClaimedByOther(4, mi);
                                        const isCompleted = m.completed || otherTerritory || otherMission;
                                        const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(4, mi) ?? getTerritoryClaimColor(4) ?? myColor) : myColor;
                                        return (
                                            <TouchableOpacity
                                                key={`wh-${mi}`}
                                                onPress={() => handleNodeTap(4, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    locked && styles.nodeLocked,
                                                    !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                    <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                        <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    <View style={styles.compass}>
                                        <Text style={styles.compassN}>N</Text>
                                        <Text style={styles.compassArrow}>↑</Text>
                                    </View>
                                </View>
                            </ScrollView>
                        ) : (
                            <ScrollView
                                style={[styles.mapFrame, styles.mapScrollViewport, { width: MAP_W, height: MAP_W }]}
                                contentContainerStyle={{ width: MAP_W, height: MAP_W }}
                                showsHorizontalScrollIndicator={false}
                                showsVerticalScrollIndicator={false}
                                minimumZoomScale={1}
                                maximumZoomScale={3}
                                centerContent={true}
                                scrollEventThrottle={16}
                            >
                            <View style={[styles.mapFrameInner, { width: MAP_W, height: MAP_W }]}>
                                <Image source={require('../../../../assets/images/territory_map.png')} style={StyleSheet.absoluteFill} resizeMode="stretch" />
                                {game.territories.map((t, i) => {
                                    const pin = SHAPES[i];
                                    const territoryColor = TERRITORY_COLORS[i] ?? TERRITORY_COLORS[0];
                                    const isClaimed = t.status === 'claimed';
                                    const isProgress = t.status === 'in_progress';
                                    const locked = isTerritoryLocked(i);
                                    return (
                                        <View key={t.id} style={[styles.pinContainer, { top: pin.top as any, left: pin.left as any, right: pin.right as any }]}>
                                            {!locked && getClaimedByUid(i) === user?.uid && (<View style={styles.turfBadge}><Text style={styles.turfBadgeText}>👑 YOUR TURF</Text></View>)}
                                            <TouchableOpacity activeOpacity={0.7} onPress={() => handleTerritoryTap(t, i)}>
                                                <View style={[styles.pinCircle, locked && styles.pinLocked, { borderColor: locked ? 'rgba(255,255,255,0.15)' : (getTerritoryClaimColor(i) ?? (isClaimed ? myColor : territoryColor)), backgroundColor: locked ? 'rgba(60,60,60,0.6)' : (getTerritoryClaimColor(i) ?? (isClaimed ? myColor : 'rgba(15,23,42,0.8)')) }]}>
                                                    <Text style={[styles.pinEmoji, locked && { opacity: 0.5 }]}>{locked ? '🔒' : t.emoji}</Text>
                                                    {!locked && isProgress && <View style={[styles.pulseCircle, { borderColor: territoryColor }]} />}
                                                </View>
                                            </TouchableOpacity>
                                            {i > 4 && (
                                                <View style={styles.territoryTiles}>
                                                    {t.missions.map((m, mi) => {
                                                        const otherTerritory = isTerritoryClaimedByOther(i);
                                                        const otherMission = isMissionClaimedByOther(i, mi);
                                                        const done = m.completed || otherTerritory || otherMission;
                                                        const tileColor = (otherTerritory || otherMission) ? (getMissionClaimColor(i, mi) ?? getTerritoryClaimColor(i) ?? myColor) : myColor;
                                                        return (
                                                            <TouchableOpacity key={mi} onPress={() => handleNodeTap(i, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={styles.nodeWrap}>
                                                                <View style={[styles.nodeCircle, styles.nodeInline, nodeDims.circle, done && { backgroundColor: tileColor, borderColor: tileColor }, !done && { borderColor: NODE_ACTIVE_BORDER }]}>
                                                                    <View style={[styles.nodeDepth, nodeDims.depth, done && { backgroundColor: tileColor, opacity: 0.6 }, !done && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                                    <View style={[styles.nodeInner, done && { backgroundColor: tileColor }, !done && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                                        <Text style={[styles.nodeIcon, nodeDims.icon]}>{done ? '✓' : '📷'}</Text>
                                                                    </View>
                                                                </View>
                                                            </TouchableOpacity>
                                                        );
                                                    })}
                                                </View>
                                            )}
                                            <View style={styles.pinLabel}>
                                                <Text style={[styles.pinName, locked && { color: 'rgba(255,255,255,0.4)' }, (getClaimedByUid(i) === user?.uid) && !locked && { color: myColor }]}>{t.name}</Text>
                                                {locked && <Text style={styles.lockedHint}>Level {TERRITORY_UNLOCK_LEVEL[i]} to unlock</Text>}
                                                {!locked && !getClaimedByUid(i) && !isClaimed && <Text style={styles.competitiveHint}>Take this turf!</Text>}
                                                {!locked && getClaimedByUid(i) && getClaimedByUid(i) !== user?.uid && (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                        {getPlayerAvatar(getClaimedByUid(i)!) && (
                                                            <Image source={{ uri: getPlayerAvatar(getClaimedByUid(i)!) }} style={{ width: 16, height: 16, borderRadius: 8 }} />
                                                        )}
                                                        <Text style={[styles.competitiveHint, { color: getTerritoryClaimColor(i) ?? undefined }]}>Claimed</Text>
                                                    </View>
                                                )}
                                            </View>
                                        </View>
                                    );
                                })}
                                {game.territories[0]?.missions.map((m, mi) => {
                                    const raw = GREENWOOD_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left } = clampGreenwoodEntry(raw);
                                    const locked = isTerritoryLocked(0);
                                    const otherTerritory = isTerritoryClaimedByOther(0);
                                    const otherMission = isMissionClaimedByOther(0, mi);
                                    const isCompleted = m.completed || otherTerritory || otherMission;
                                    const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(0, mi) ?? getTerritoryClaimColor(0) ?? myColor) : myColor;
                                    return (
                                        <TouchableOpacity key={`gw-${mi}`} onPress={() => handleNodeTap(0, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, nodeDims.circle, locked && styles.nodeLocked, !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                    <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                                {game.territories[1]?.missions.map((m, mi) => {
                                    const raw = AQUA_BAY_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left } = clampAquaBayEntry(raw);
                                    const locked = isTerritoryLocked(1);
                                    const otherTerritory = isTerritoryClaimedByOther(1);
                                    const otherMission = isMissionClaimedByOther(1, mi);
                                    const isCompleted = m.completed || otherTerritory || otherMission;
                                    const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(1, mi) ?? getTerritoryClaimColor(1) ?? myColor) : myColor;
                                    return (
                                        <TouchableOpacity key={`ab-${mi}`} onPress={() => handleNodeTap(1, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, nodeDims.circle, locked && styles.nodeLocked, !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                    <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                                {game.territories[2]?.missions.map((m, mi) => {
                                    const raw = SOLAR_PEAK_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left } = clampSolarPeakEntry(raw);
                                    const locked = isTerritoryLocked(2);
                                    const otherTerritory = isTerritoryClaimedByOther(2);
                                    const otherMission = isMissionClaimedByOther(2, mi);
                                    const isCompleted = m.completed || otherTerritory || otherMission;
                                    const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(2, mi) ?? getTerritoryClaimColor(2) ?? myColor) : myColor;
                                    return (
                                        <TouchableOpacity key={`sp-${mi}`} onPress={() => handleNodeTap(2, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, nodeDims.circle, locked && styles.nodeLocked, !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                    <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                                {game.territories[3]?.missions.map((m, mi) => {
                                    const raw = URBAN_CORE_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left } = clampUrbanCoreEntry(raw);
                                    const locked = isTerritoryLocked(3);
                                    const otherTerritory = isTerritoryClaimedByOther(3);
                                    const otherMission = isMissionClaimedByOther(3, mi);
                                    const isCompleted = m.completed || otherTerritory || otherMission;
                                    const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(3, mi) ?? getTerritoryClaimColor(3) ?? myColor) : myColor;
                                    return (
                                        <TouchableOpacity key={`uc-${mi}`} onPress={() => handleNodeTap(3, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, nodeDims.circle, locked && styles.nodeLocked, !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                    <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                                {game.territories[4]?.missions.map((m, mi) => {
                                    const raw = WILD_HAVEN_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left } = clampWildHavenEntry(raw);
                                    const locked = isTerritoryLocked(4);
                                    const otherTerritory = isTerritoryClaimedByOther(4);
                                    const otherMission = isMissionClaimedByOther(4, mi);
                                    const isCompleted = m.completed || otherTerritory || otherMission;
                                    const nodeColor = (otherTerritory || otherMission) ? (getMissionClaimColor(4, mi) ?? getTerritoryClaimColor(4) ?? myColor) : myColor;
                                    return (
                                        <TouchableOpacity key={`wh-${mi}`} onPress={() => handleNodeTap(4, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, nodeDims.absolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, nodeDims.circle, locked && styles.nodeLocked, !locked && isCompleted && { backgroundColor: nodeColor, borderColor: nodeColor, shadowColor: nodeColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !locked && !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, nodeDims.depth, !locked && isCompleted && { backgroundColor: nodeColor, opacity: 0.6 }, (locked || !isCompleted) && { backgroundColor: locked ? '#555' : '#E6A800', opacity: locked ? 0.3 : 0.5 }]} />
                                                <View style={[styles.nodeInner, nodeDims.inner, !locked && isCompleted && { backgroundColor: nodeColor }, !locked && !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }, locked && { backgroundColor: 'rgba(80,80,80,0.5)' }]}>
                                                    <Text style={[styles.nodeIcon, nodeDims.icon]}>{locked ? '🔒' : (isCompleted ? '✓' : '📷')}</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                                <View style={styles.compass}><Text style={styles.compassN}>N</Text><Text style={styles.compassArrow}>↑</Text></View>
                            </View>
                            </ScrollView>
                        )}
                    </View>

                    {/* Challenge modal when user taps a tile on the map */}
                    {user && selectedTerritoryIndex !== null && selectedMissionIndex !== null && game && (() => {
                        const t = game.territories[selectedTerritoryIndex];
                        const m = t?.missions[selectedMissionIndex];
                        if (!t || !m) return null;
                        return (
                            <MissionChallengeModal
                                visible={true}
                                mission={m}
                                missionIndex={selectedMissionIndex}
                                territoryIndex={selectedTerritoryIndex}
                                game={game}
                                userId={user.uid}
                                onGameUpdate={setGame}
                                onClose={() => setSelectedMissionIndex(null)}
                                roomCode={roomCode ?? undefined}
                                singlePlayer={isSinglePlayer}
                            />
                        );
                    })()}

                    {/* Legend */}
                    <View style={styles.legend}>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                            <Text style={styles.legendName}>Claimed</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendDot, { backgroundColor: 'rgba(59,130,246,0.4)' }]} />
                            <Text style={styles.legendName}>In Progress</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendDot, { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }]} />
                            <Text style={styles.legendName}>Unclaimed</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* Winner modal — shown when room game ends */}
            <Modal visible={showWinnerModal} transparent animationType="fade" onRequestClose={dismissWinnerModal}>
                <View style={styles.winnerOverlay}>
                    <View style={styles.winnerCard}>
                        <Text style={styles.winnerTitle}>Game Over!</Text>
                        {winnerRankings.length > 0 && (
                            <>
                                <Text style={styles.winnerCrown}>👑</Text>
                                {winnerRankings[0].avatarUrl ? (
                                    <Image source={{ uri: winnerRankings[0].avatarUrl }} style={[styles.winnerAvatar, { borderColor: winnerRankings[0].color }]} />
                                ) : (
                                    <View style={[styles.winnerAvatarFallback, { backgroundColor: winnerRankings[0].color + '30', borderColor: winnerRankings[0].color }]}>
                                        <Text style={styles.winnerInitial}>{winnerRankings[0].displayName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                    </View>
                                )}
                                <Text style={[styles.winnerName, { color: winnerRankings[0].color }]}>{winnerRankings[0].displayName || 'Player'}</Text>
                                <Text style={styles.winnerScoreLabel}>{winnerRankings[0].score} pts  ·  {winnerRankings[0].tiles} tiles</Text>
                            </>
                        )}

                        {winnerRankings.length > 1 && (
                            <View style={styles.winnerRunnerUps}>
                                {winnerRankings.slice(1).map((p, idx) => (
                                    <View key={p.uid} style={styles.winnerRunnerRow}>
                                        <Text style={styles.winnerRank}>#{idx + 2}</Text>
                                        {p.avatarUrl ? (
                                            <Image source={{ uri: p.avatarUrl }} style={[styles.winnerRunnerAvatar, { borderColor: p.color }]} />
                                        ) : (
                                            <View style={[styles.winnerRunnerAvatarFallback, { backgroundColor: p.color + '30', borderColor: p.color }]}>
                                                <Text style={styles.winnerRunnerInitialText}>{p.displayName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                            </View>
                                        )}
                                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600', flex: 1 }} numberOfLines={1}>{p.displayName || 'Player'}</Text>
                                        <Text style={{ color: p.color, fontSize: 14, fontWeight: '800' }}>{p.score}</Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        <TouchableOpacity style={styles.winnerDismissBtn} onPress={dismissWinnerModal}>
                            <Text style={styles.winnerDismissText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Chapter unlock modal — single-player story */}
            {isSinglePlayer && chapterModalTerritoryIdx != null && (
                <Modal visible transparent animationType="fade">
                    <View style={styles.chapterOverlay}>
                        <View style={styles.chapterCard}>
                            <Text style={styles.chapterEmoji}>{game?.territories[chapterModalTerritoryIdx]?.emoji ?? '📖'}</Text>
                            <Text style={styles.chapterTitle}>{CHAPTER_LORE[chapterModalTerritoryIdx]?.title ?? `Chapter ${chapterModalTerritoryIdx + 1}`}</Text>
                            <Text style={styles.chapterLore}>{CHAPTER_LORE[chapterModalTerritoryIdx]?.lore ?? ''}</Text>
                            <TouchableOpacity style={styles.chapterBtn} onPress={handleChapterDismiss}>
                                <Text style={styles.chapterBtnText}>Continue</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            )}

            {/* Journal entry modal — single-player story */}
            {isSinglePlayer && journalEntry && (
                <Modal visible transparent animationType="fade">
                    <View style={styles.chapterOverlay}>
                        <View style={[styles.chapterCard, styles.journalCard]}>
                            <Text style={styles.journalIcon}>📔</Text>
                            <Text style={styles.journalLabel}>Journal</Text>
                            <Text style={styles.journalText}>{journalEntry.text}</Text>
                            <TouchableOpacity style={styles.chapterBtn} onPress={() => setJournalEntry(null)}>
                                <Text style={styles.chapterBtnText}>Close</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            )}
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    scrollView: { flex: 1, zIndex: 10 },
    content: {
        paddingTop: Platform.OS === 'web' ? 16 : 56,
        paddingBottom: 40,
        alignSelf: 'center',
        width: '100%',
    },
    loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, zIndex: 10 },
    loadingText: { color: 'rgba(255,255,255,0.5)', fontSize: 15 },

    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minWidth: 0 },
    headerCenterSinglePlayer: { justifyContent: 'flex-start', paddingLeft: 4 },
    headerTitleWrap: { flex: 1, minWidth: 0, gap: 2 },
    changeCharacterLink: { alignSelf: 'flex-start', paddingVertical: 2 },
    changeCharacterLinkText: { color: 'rgba(255,193,7,0.9)', fontSize: 12, fontWeight: '600' },
    headerBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    backArrow: { color: '#FFF', fontSize: 26, fontWeight: '300', marginTop: -2 },
    headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFF' },
    storyAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
    resetIcon: { fontSize: 22, color: 'rgba(255,255,255,0.5)' },

    scoreBar: {
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20,
        padding: 14, marginBottom: 16,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    scoreBarNarrow: {
        flexDirection: 'column', gap: 12, padding: 18,
    },
    scoreRowNarrow: {
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', width: '100%',
    },
    scoreItem: { alignItems: 'center', gap: 2, minWidth: 72 },
    scoreEmoji: { fontSize: 18 },
    scoreValue: { fontSize: 18, fontWeight: '900', color: '#FFF' },
    scoreLabel: { fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
    scoreDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.08)' },

    victoryBanner: {
        backgroundColor: 'rgba(255,193,7,0.12)', borderRadius: 20,
        padding: 18, alignItems: 'center', marginBottom: 16, gap: 4,
        borderWidth: 1, borderColor: 'rgba(255,193,7,0.25)',
    },
    victoryEmoji: { fontSize: 44 },
    victoryText: { fontSize: 20, fontWeight: '900', color: '#FFC107' },
    victoryScore: { fontSize: 15, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },

    // Map wrapper — centers map when smaller than content (e.g. on phone)
    mapWrap: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 24,
    },
    mapFrame: {
        position: 'relative',
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        borderWidth: 2,
        borderColor: 'rgba(59,130,246,0.2)',
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    mapScrollViewport: {
        overflow: 'hidden',
    },
    mapZoomViewport: {
        overflow: 'hidden',
    },
    mapFrameInner: {
        position: 'relative',
        overflow: 'hidden',
        aspectRatio: 1,
    },

    // Pins
    pinContainer: {
        position: 'absolute',
        alignItems: 'center',
        zIndex: 10,
    },
    pinLocked: { opacity: 0.85 },
    pinCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 3,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    pinEmoji: {
        fontSize: 22,
    },
    pinIcon: {
        fontSize: 18,
    },
    pinLabel: {
        marginTop: 6,
        backgroundColor: 'rgba(15,23,42,0.85)',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 8,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        minWidth: 90,
    },
    pinName: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: -0.2,
        textAlign: 'center',
    },
    lockedHint: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 9,
        fontWeight: '700',
    },
    competitiveHint: {
        color: 'rgba(255,193,7,0.8)',
        fontSize: 8,
        fontWeight: '900',
        marginTop: 1,
        textAlign: 'center',
        maxWidth: 70,
    },
    turfBadge: {
        position: 'absolute',
        top: -18,
        backgroundColor: '#FFC107',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        zIndex: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    turfBadgeText: {
        color: '#0F172A',
        fontSize: 7,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    pulseCircle: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        opacity: 0.6,
    },

    // Round nodes (levels) near the label — just circles, no stars
    territoryTiles: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 4,
        marginTop: 4,
        maxWidth: 76,
    },
    node: {
        width: NODE_SIZE_BASE,
        height: NODE_SIZE_BASE,
        borderRadius: NODE_SIZE_BASE / 2,
        borderWidth: 1.5,
    },
    nodeWrap: { alignItems: 'center', justifyContent: 'center' },
    nodeInline: { shadowOpacity: 0, elevation: 2 },
    nodeAbsolute: {
        position: 'absolute',
        width: NODE_SIZE_BASE,
        minHeight: NODE_SIZE_BASE + 10,
        alignItems: 'center',
        justifyContent: 'flex-start',
        zIndex: 15,
    },
    nodeLocked: {
        backgroundColor: 'rgba(80,80,80,0.5)',
        borderColor: 'rgba(255,255,255,0.15)',
        opacity: 0.9,
    },
    nodeCircle: {
        width: NODE_SIZE_BASE,
        height: NODE_SIZE_BASE,
        borderRadius: NODE_SIZE_BASE / 2,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderColor: 'rgba(255,255,255,0.2)',
    },
    nodeDepth: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: '50%',
        borderBottomLeftRadius: NODE_SIZE_BASE / 2,
        borderBottomRightRadius: NODE_SIZE_BASE / 2,
    },
    nodeInner: {
        width: Math.round(NODE_SIZE_BASE * NODE_INNER_RATIO),
        height: Math.round(NODE_SIZE_BASE * NODE_INNER_RATIO),
        borderRadius: Math.round(NODE_SIZE_BASE * NODE_INNER_RATIO) / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NODE_ACTIVE_COLOR,
    },
    nodeIcon: {
        fontSize: 10,
        color: '#FFF',
        fontWeight: '900',
    },
    nodeNumber: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 8,
        fontWeight: '800',
        marginTop: 2,
    },
    territoryBoundsBox: {
        position: 'absolute',
        borderWidth: 2,
        borderRadius: 4,
        backgroundColor: 'transparent',
    },

    compass: { position: 'absolute', bottom: 10, right: 14, alignItems: 'center', opacity: 0.25 },
    compassN: { color: '#FFF', fontSize: 10, fontWeight: '800' },
    compassArrow: { color: '#FFF', fontSize: 12, marginTop: -4 },

    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendName: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '500' },

    // XP / Level
    xpBar: {
        backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16,
        padding: 14, marginBottom: 16,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    xpHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    levelBadge: {
        backgroundColor: '#FFC107', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
    },
    levelBadgeText: { color: '#1A1D2E', fontSize: 11, fontWeight: '900', letterSpacing: 0.3 },
    xpLevelTitle: { color: '#FFF', fontSize: 14, fontWeight: '700', flex: 1 },
    xpText: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '600' },
    xpTrack: {
        height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden',
    },
    xpFill: {
        height: '100%', borderRadius: 3,
        backgroundColor: '#FFC107',
    },

    // Lock badge
    lockBadge: {
        backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 10, paddingVertical: 4,
        borderRadius: 10, marginTop: 6,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    lockBadgeText: { color: 'rgba(255,255,255,0.5)', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

    // Room-mode player bar
    roomPlayersBar: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 16,
        flexWrap: 'wrap',
    },
    roomPlayerCard: {
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 14,
        paddingVertical: 10,
        paddingHorizontal: 10,
        minWidth: 72,
        flex: 1,
        maxWidth: 110,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.08)',
        position: 'relative',
    },
    roomPlayerAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 2,
        marginBottom: 6,
    },
    roomPlayerAvatarFallback: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    roomPlayerInitial: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '800',
    },
    roomPlayerName: {
        fontSize: 11,
        fontWeight: '700',
        maxWidth: 80,
        textAlign: 'center',
    },
    roomPlayerScore: {
        fontSize: 18,
        fontWeight: '900',
        marginTop: 2,
    },
    roomPlayerTiles: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 9,
        fontWeight: '600',
        marginTop: 1,
    },
    roomPlayerLeader: {
        position: 'absolute',
        top: -8,
        right: -4,
        fontSize: 16,
    },

    // Winner modal
    winnerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    winnerCard: {
        backgroundColor: '#1a1d2e',
        borderRadius: 24,
        padding: 28,
        alignItems: 'center',
        width: '100%',
        maxWidth: 340,
        borderWidth: 2,
        borderColor: 'rgba(255,193,7,0.4)',
        shadowColor: '#FFC107',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 20,
    },
    chapterOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    chapterCard: {
        backgroundColor: '#1a1d2e',
        borderRadius: 24,
        padding: 28,
        alignItems: 'center',
        width: '100%',
        maxWidth: 340,
        borderWidth: 2,
        borderColor: 'rgba(59,130,246,0.4)',
    },
    chapterEmoji: { fontSize: 48, marginBottom: 12 },
    chapterTitle: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 12, textAlign: 'center' },
    chapterLore: { color: 'rgba(255,255,255,0.75)', fontSize: 15, lineHeight: 24, textAlign: 'center', marginBottom: 24 },
    chapterBtn: {
        backgroundColor: '#3B82F6',
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 16,
    },
    chapterBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    journalCard: { borderColor: 'rgba(245,158,11,0.4)' },
    journalIcon: { fontSize: 40, marginBottom: 8 },
    journalLabel: { color: 'rgba(255,193,7,0.9)', fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 12 },
    journalText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, lineHeight: 26, textAlign: 'center', fontStyle: 'italic', marginBottom: 24 },
    winnerTitle: {
        color: '#fff',
        fontSize: 26,
        fontWeight: '900',
        letterSpacing: 1,
        marginBottom: 8,
    },
    winnerCrown: {
        fontSize: 40,
        marginBottom: 4,
    },
    winnerAvatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        borderWidth: 3,
        marginBottom: 10,
    },
    winnerAvatarFallback: {
        width: 72,
        height: 72,
        borderRadius: 36,
        borderWidth: 3,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
    },
    winnerInitial: {
        color: '#fff',
        fontSize: 30,
        fontWeight: '900',
    },
    winnerName: {
        fontSize: 20,
        fontWeight: '800',
        marginBottom: 4,
    },
    winnerScoreLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 16,
    },
    winnerRunnerUps: {
        width: '100%',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
        paddingTop: 14,
        gap: 10,
    },
    winnerRunnerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    winnerRank: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 14,
        fontWeight: '800',
        width: 24,
    },
    winnerRunnerAvatar: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 2,
    },
    winnerRunnerAvatarFallback: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    winnerRunnerInitialText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '800',
    },
    winnerDismissBtn: {
        marginTop: 18,
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 32,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    winnerDismissText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
});
