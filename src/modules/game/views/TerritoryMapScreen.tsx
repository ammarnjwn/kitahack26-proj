/**
 * Territory Map Screen — Game-style map with irregular territory shapes
 * On phone: pannable ScrollView (centered); on web: static map.
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView, Modal,
    StyleSheet, Platform, Alert, ActivityIndicator, useWindowDimensions, Image,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import { loadOrCreateGame, resetGame } from '../gameService';
import { GameState, Territory, TERRITORY_DEFS, LEVEL_TITLES, getLevelProgress, getXPForNextLevel, PLAYER_COLORS } from '../types';
import { ScreenBackground } from '../../../shared/ScreenBackground';
import MissionChallengeModal from './MissionChallengeModal';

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
/** Width below this is treated as "phone" (uses PHONE_* settings). */
const NARROW_BREAKPOINT = 380;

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

const NODE_SIZE = 20; // round nodes (levels) — tile-style
const NODE_INNER = 14;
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
    { top: '16%', left: '58%', node: 1 },
    { top: '12%', left: '62%', node: 2 },
    { top: '20%', left: '65%', node: 3 },
    { top: '14%', left: '72%', node: 4 },
    { top: '24%', left: '68%', node: 5 },
    { top: '10%', left: '75%', node: 6 },
    { top: '28%', left: '60%', node: 7 },
    { top: '18%', left: '78%', node: 8 },
    { top: '22%', left: '74%', node: 9 },
    { top: '26%', left: '70%', node: 10 },
    { top: '30%', left: '64%', node: 11 },
    { top: '8%', left: '68%', node: 12 },
    { top: '32%', left: '72%', node: 13 },
    { top: '14%', left: '82%', node: 14 },
    { top: '24%', left: '80%', node: 15 },
];

const AQUA_BAY_BOUNDS = { leftMin: 55, leftMax: 90, topMin: 2, topMax: 38 };

function clampAquaBayPosition(pos: { top: string; left: string }): { top: string; left: string } {
    const pct = (s: string) => Math.min(100, Math.max(0, parseFloat(s) || 0));
    const left = Math.min(AQUA_BAY_BOUNDS.leftMax, Math.max(AQUA_BAY_BOUNDS.leftMin, pct(pos.left)));
    const top = Math.min(AQUA_BAY_BOUNDS.topMax, Math.max(AQUA_BAY_BOUNDS.topMin, pct(pos.top)));
    return { top: `${top}%`, left: `${left}%` };
}

function clampAquaBayEntry(entry: { top: string; left: string; node: number }) {
    return { ...clampAquaBayPosition(entry), node: entry.node };
}

const AQUA_BAY_BORDER_COLOR = '#3B82F6';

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

    useEffect(() => {
        if (!isNarrow || mapContentSize <= MAP_W) return;
        const offset = (mapContentSize - MAP_W) / 2;
        const t = setTimeout(() => {
            mapScrollRef.current?.scrollTo({ x: offset, y: offset, animated: false });
        }, 50);
        return () => clearTimeout(t);
    }, [isNarrow, MAP_W, mapContentSize]);

    const { user } = useAuth();
    const [game, setGame] = useState<GameState | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedTerritoryIndex, setSelectedTerritoryIndex] = useState<number | null>(null);
    const [selectedMissionIndex, setSelectedMissionIndex] = useState<number | null>(null);

    const loadGame = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try { setGame(await loadOrCreateGame(user.uid)); }
        catch (e: any) { Alert.alert('Error', e.message || 'Failed to load game'); }
        setLoading(false);
    };

    useFocusEffect(useCallback(() => { loadGame(); }, [user?.uid]));

    const handleTerritoryTap = (territory: Territory, index: number) => {
        if (territory.status === 'claimed') {
            Alert.alert('✅ Already Claimed!', `You've conquered ${territory.name}!`);
            return;
        }
        setSelectedTerritoryIndex(index);
        setSelectedMissionIndex(null);
    };

    const handleNodeTap = (territoryIdx: number, missionIdx: number) => {
        const t = game!.territories[territoryIdx];
        const m = t.missions[missionIdx];
        if (m.completed) { Alert.alert('✅ Done!', `You completed this level.`); return; }
        // All levels available from the start — no "complete previous first" lock
        setSelectedTerritoryIndex(territoryIdx);
        setSelectedMissionIndex(missionIdx);
    };

    const handleBack = () => {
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

    const playerLevel = game.level || 1;
    /** Your colour — conquered tiles and claimed territory show in this colour */
    const myColor = PLAYER_COLORS[0];

    const getFill = (t: Territory, idx: number) => {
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
                        <Text style={styles.headerTitle}>🗺️ Territory Map</Text>
                        <TouchableOpacity style={styles.headerBtn} onPress={handleReset}>
                            <Text style={styles.resetIcon}>↻</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Score Bar — 2x2 grid on narrow (phone) to match web spacing, single row on wide */}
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
                                        resizeMode="cover"
                                    />
                                    {game.territories.map((t, i) => {
                                        const pin = SHAPES[i];
                                        const territoryColor = TERRITORY_COLORS[i] ?? TERRITORY_COLORS[0];
                                        const isClaimed = t.status === 'claimed';
                                        const isProgress = t.status === 'in_progress';
                                        return (
                                            <View key={t.id} style={[styles.pinContainer, { top: pin.top as any, left: pin.left as any, right: pin.right as any }]}>
                                                {isClaimed && (
                                                    <View style={styles.turfBadge}>
                                                        <Text style={styles.turfBadgeText}>👑 YOUR TURF</Text>
                                                    </View>
                                                )}
                                                <TouchableOpacity activeOpacity={0.7} onPress={() => handleTerritoryTap(t, i)}>
                                                    <View style={[styles.pinCircle, {
                                                        borderColor: isClaimed ? myColor : territoryColor,
                                                        backgroundColor: isClaimed ? myColor : 'rgba(15,23,42,0.8)',
                                                    }]}>
                                                        <Text style={styles.pinEmoji}>{t.emoji}</Text>
                                                        {isProgress && <View style={[styles.pulseCircle, { borderColor: territoryColor }]} />}
                                                    </View>
                                                </TouchableOpacity>
                                                {i > 1 && (
                                                    <View style={styles.territoryTiles}>
                                                        {t.missions.map((m, mi) => {
                                                            const done = m.completed;
                                                            return (
                                                                <TouchableOpacity key={mi} onPress={() => handleNodeTap(i, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={styles.nodeWrap}>
                                                                    <View style={[styles.nodeCircle, styles.nodeInline, done && { backgroundColor: myColor, borderColor: myColor }, !done && { borderColor: NODE_ACTIVE_BORDER }]}>
                                                                        <View style={[styles.nodeDepth, done && { backgroundColor: myColor, opacity: 0.6 }, !done && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                                        <View style={[styles.nodeInner, done && { backgroundColor: myColor }, !done && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                                            <Text style={styles.nodeIcon}>{done ? '✓' : m.type === 'photo' ? '📷' : '📝'}</Text>
                                                                        </View>
                                                                    </View>
                                                                </TouchableOpacity>
                                                            );
                                                        })}
                                                    </View>
                                                )}
                                                <View style={styles.pinLabel}>
                                                    <Text style={[styles.pinName, isClaimed && { color: myColor }]}>{t.name}</Text>
                                                    {!isClaimed && <Text style={styles.competitiveHint}>Take this turf!</Text>}
                                                </View>
                                            </View>
                                        );
                                    })}
                                    {/* Blue border: Aqua Bay territory bounds */}
                                    <View style={[styles.territoryBoundsBox, { left: `${AQUA_BAY_BOUNDS.leftMin}%`, top: `${AQUA_BAY_BOUNDS.topMin}%`, width: `${AQUA_BAY_BOUNDS.leftMax - AQUA_BAY_BOUNDS.leftMin}%`, height: `${AQUA_BAY_BOUNDS.topMax - AQUA_BAY_BOUNDS.topMin}%`, borderColor: AQUA_BAY_BORDER_COLOR }]} />
                                    {/* Greenwood: 15 nodes spread over the territory */}
                                    {game.territories[0]?.missions.map((m, mi) => {
                                        const raw = GREENWOOD_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left, node } = clampGreenwoodEntry(raw);
                                        const isCompleted = m.completed;
                                        return (
                                            <TouchableOpacity
                                                key={`gw-${mi}`}
                                                onPress={() => handleNodeTap(0, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    isCompleted && { backgroundColor: myColor, borderColor: myColor, shadowColor: myColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, isCompleted && { backgroundColor: myColor, opacity: 0.6 }, !isCompleted && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                    <View style={[styles.nodeInner, isCompleted && { backgroundColor: myColor }, !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                        <Text style={styles.nodeIcon}>{isCompleted ? '✓' : m.type === 'photo' ? '📷' : '📝'}</Text>
                                                    </View>
                                                </View>
                                                <Text style={styles.nodeNumber}>{node}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* Aqua Bay: 15 nodes spread over the territory */}
                                    {game.territories[1]?.missions.map((m, mi) => {
                                        const raw = AQUA_BAY_NODE_POSITIONS[mi];
                                        if (!raw) return null;
                                        const { top, left, node } = clampAquaBayEntry(raw);
                                        const isCompleted = m.completed;
                                        return (
                                            <TouchableOpacity
                                                key={`ab-${mi}`}
                                                onPress={() => handleNodeTap(1, mi)}
                                                activeOpacity={0.8}
                                                hitSlop={NODE_HIT_SLOP}
                                                style={[styles.nodeAbsolute, { top: top as any, left: left as any }]}
                                            >
                                                <View style={[
                                                    styles.nodeCircle,
                                                    isCompleted && { backgroundColor: myColor, borderColor: myColor, shadowColor: myColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                    !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
                                                ]}>
                                                    <View style={[styles.nodeDepth, isCompleted && { backgroundColor: myColor, opacity: 0.6 }, !isCompleted && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                    <View style={[styles.nodeInner, isCompleted && { backgroundColor: myColor }, !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                        <Text style={styles.nodeIcon}>{isCompleted ? '✓' : m.type === 'photo' ? '📷' : '📝'}</Text>
                                                    </View>
                                                </View>
                                                <Text style={styles.nodeNumber}>{node}</Text>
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
                                <Image source={require('../../../../assets/images/territory_map.png')} style={StyleSheet.absoluteFill} resizeMode="cover" />
                                <View style={[styles.territoryBoundsBox, { left: `${AQUA_BAY_BOUNDS.leftMin}%`, top: `${AQUA_BAY_BOUNDS.topMin}%`, width: `${AQUA_BAY_BOUNDS.leftMax - AQUA_BAY_BOUNDS.leftMin}%`, height: `${AQUA_BAY_BOUNDS.topMax - AQUA_BAY_BOUNDS.topMin}%`, borderColor: AQUA_BAY_BORDER_COLOR }]} />
                                {game.territories.map((t, i) => {
                                    const pin = SHAPES[i];
                                    const territoryColor = TERRITORY_COLORS[i] ?? TERRITORY_COLORS[0];
                                    const isClaimed = t.status === 'claimed';
                                    const isProgress = t.status === 'in_progress';
                                    return (
                                        <View key={t.id} style={[styles.pinContainer, { top: pin.top as any, left: pin.left as any, right: pin.right as any }]}>
                                            {isClaimed && (<View style={styles.turfBadge}><Text style={styles.turfBadgeText}>👑 YOUR TURF</Text></View>)}
                                            <TouchableOpacity activeOpacity={0.7} onPress={() => handleTerritoryTap(t, i)}>
                                                <View style={[styles.pinCircle, { borderColor: isClaimed ? myColor : territoryColor, backgroundColor: isClaimed ? myColor : 'rgba(15,23,42,0.8)' }]}>
                                                    <Text style={styles.pinEmoji}>{t.emoji}</Text>
                                                    {isProgress && <View style={[styles.pulseCircle, { borderColor: territoryColor }]} />}
                                                </View>
                                            </TouchableOpacity>
                                            {i > 1 && (
                                                <View style={styles.territoryTiles}>
                                                    {t.missions.map((m, mi) => {
                                                        const done = m.completed;
                                                        return (
                                                            <TouchableOpacity key={mi} onPress={() => handleNodeTap(i, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={styles.nodeWrap}>
                                                                <View style={[styles.nodeCircle, styles.nodeInline, done && { backgroundColor: myColor, borderColor: myColor }, !done && { borderColor: NODE_ACTIVE_BORDER }]}>
                                                                    <View style={[styles.nodeDepth, done && { backgroundColor: myColor, opacity: 0.6 }, !done && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                                    <View style={[styles.nodeInner, done && { backgroundColor: myColor }, !done && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                                        <Text style={styles.nodeIcon}>{done ? '✓' : m.type === 'photo' ? '📷' : '📝'}</Text>
                                                                    </View>
                                                                </View>
                                                            </TouchableOpacity>
                                                        );
                                                    })}
                                                </View>
                                            )}
                                            <View style={styles.pinLabel}>
                                                <Text style={[styles.pinName, isClaimed && { color: myColor }]}>{t.name}</Text>
                                                {!isClaimed && <Text style={styles.competitiveHint}>Take this turf!</Text>}
                                            </View>
                                        </View>
                                    );
                                })}
                                {game.territories[0]?.missions.map((m, mi) => {
                                    const raw = GREENWOOD_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left, node } = clampGreenwoodEntry(raw);
                                    const isCompleted = m.completed;
                                    return (
                                        <TouchableOpacity key={`gw-${mi}`} onPress={() => handleNodeTap(0, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, isCompleted && { backgroundColor: myColor, borderColor: myColor, shadowColor: myColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, isCompleted && { backgroundColor: myColor, opacity: 0.6 }, !isCompleted && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                <View style={[styles.nodeInner, isCompleted && { backgroundColor: myColor }, !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                    <Text style={styles.nodeIcon}>{isCompleted ? '✓' : m.type === 'photo' ? '📷' : '📝'}</Text>
                                                </View>
                                            </View>
                                            <Text style={styles.nodeNumber}>{node}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                                {game.territories[1]?.missions.map((m, mi) => {
                                    const raw = AQUA_BAY_NODE_POSITIONS[mi];
                                    if (!raw) return null;
                                    const { top, left, node } = clampAquaBayEntry(raw);
                                    const isCompleted = m.completed;
                                    return (
                                        <TouchableOpacity key={`ab-${mi}`} onPress={() => handleNodeTap(1, mi)} activeOpacity={0.8} hitSlop={NODE_HIT_SLOP} style={[styles.nodeAbsolute, { top: top as any, left: left as any }]}>
                                            <View style={[styles.nodeCircle, isCompleted && { backgroundColor: myColor, borderColor: myColor, shadowColor: myColor, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }, !isCompleted && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: NODE_ACTIVE_BORDER, shadowColor: NODE_ACTIVE_COLOR, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 }]}>
                                                <View style={[styles.nodeDepth, isCompleted && { backgroundColor: myColor, opacity: 0.6 }, !isCompleted && { backgroundColor: '#E6A800', opacity: 0.5 }]} />
                                                <View style={[styles.nodeInner, isCompleted && { backgroundColor: myColor }, !isCompleted && { backgroundColor: NODE_ACTIVE_COLOR }]}>
                                                    <Text style={styles.nodeIcon}>{isCompleted ? '✓' : m.type === 'photo' ? '📷' : '📝'}</Text>
                                                </View>
                                            </View>
                                            <Text style={styles.nodeNumber}>{node}</Text>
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
    headerBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    backArrow: { color: '#FFF', fontSize: 26, fontWeight: '300', marginTop: -2 },
    headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFF' },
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
    },

    // Pins
    pinContainer: {
        position: 'absolute',
        alignItems: 'center',
        zIndex: 10,
    },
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
        width: NODE_SIZE,
        height: NODE_SIZE,
        borderRadius: NODE_SIZE / 2,
        borderWidth: 1.5,
    },
    nodeWrap: { alignItems: 'center', justifyContent: 'center' },
    nodeInline: { shadowOpacity: 0, elevation: 2 },
    nodeAbsolute: {
        position: 'absolute',
        width: NODE_SIZE,
        minHeight: NODE_SIZE + 10,
        alignItems: 'center',
        justifyContent: 'flex-start',
        zIndex: 15,
    },
    nodeCircle: {
        width: NODE_SIZE,
        height: NODE_SIZE,
        borderRadius: NODE_SIZE / 2,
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
        borderBottomLeftRadius: NODE_SIZE / 2,
        borderBottomRightRadius: NODE_SIZE / 2,
    },
    nodeInner: {
        width: NODE_INNER,
        height: NODE_INNER,
        borderRadius: NODE_INNER / 2,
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
});
