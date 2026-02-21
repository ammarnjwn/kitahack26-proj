/**
 * Territory Map Screen — Game-style map with irregular territory shapes
 * Uses creative border-radius + absolute positioning for map-like feel
 */
import React, { useState, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView,
    StyleSheet, Platform, Alert, ActivityIndicator, Dimensions, Image,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import { loadOrCreateGame, resetGame } from '../gameService';
import { GameState, Territory, TERRITORY_DEFS, LEVEL_TITLES, getLevelProgress, getXPForNextLevel } from '../types';
import { ScreenBackground } from '../../../shared/ScreenBackground';

const { width: SW } = Dimensions.get('window');
const MAP_PAD = 16;
const MAX_MAP_WIDTH = 800;
const MAP_W = Math.min(SW - MAP_PAD * 2, MAX_MAP_WIDTH);

const SDG_COLORS: Record<string, { bg: string; label: string }> = {
    'SDG 11': { bg: '#F59E0B', label: 'Cities' },
    'SDG 13': { bg: '#3B82F6', label: 'Climate' },
    'SDG 15': { bg: '#10B981', label: 'Life on Land' },
};

// Each territory pin - positioned precisely over the illustrated islands
const SHAPES = [
    { // Greenwood - Top Left (Green Island)
        top: '20%', left: '22%',
        id: 'greenwood', color: '#10B981',
    },
    { // Aqua Bay - Top Right (Blue Island)
        top: '18%', right: '25%',
        id: 'aqua_bay', color: '#3B82F6',
    },
    { // Solar Peak - Center (Orange Island)
        top: '41%', left: '42%',
        id: 'solar_peak', color: '#F59E0B',
    },
    { // Urban Core - Bottom Left (Yellow Island)
        top: '62%', left: '22%',
        id: 'urban_core', color: '#EAB308',
    },
    { // Wild Haven - Bottom Right (Pink Island)
        top: '62%', right: '25%',
        id: 'wild_haven', color: '#EC4899',
    },
];

export default function TerritoryMapScreen() {
    const { user } = useAuth();
    const [game, setGame] = useState<GameState | null>(null);
    const [loading, setLoading] = useState(true);

    const loadGame = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try { setGame(await loadOrCreateGame(user.uid)); }
        catch (e: any) { Alert.alert('Error', e.message || 'Failed to load game'); }
        setLoading(false);
    };

    useFocusEffect(useCallback(() => { loadGame(); }, [user?.uid]));

    const handleTerritoryTap = (territory: Territory, index: number) => {
        // Check level requirement
        const reqLevel = TERRITORY_DEFS[index]?.requiredLevel || 1;
        const playerLevel = game!.level || 1;
        if (playerLevel < reqLevel) {
            Alert.alert(
                '🔒 Territory Locked',
                `You need Level ${reqLevel} (${LEVEL_TITLES[reqLevel] || 'Unknown'}) to enter ${territory.name}.\n\nYour current level: ${playerLevel}`,
            );
            return;
        }
        if (territory.status === 'claimed') {
            Alert.alert('✅ Already Claimed!', `You've conquered ${territory.name}!`);
            return;
        }
        router.push({ pathname: '/game-board', params: { territoryIndex: index.toString(), mode: 'missions' } });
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
    const allClaimed = game.territories.every(t => t.status === 'claimed');

    const playerLevel = game.level || 1;

    const getFill = (t: Territory, idx: number) => {
        const reqLevel = TERRITORY_DEFS[idx]?.requiredLevel || 1;
        const isLocked = playerLevel < reqLevel;
        const sdg = SDG_COLORS[t.sdgType] || SDG_COLORS['SDG 13'];
        if (isLocked) return { bg: 'rgba(255,255,255,0.02)', border: 'rgba(255,255,255,0.06)', shadow: 'transparent' };
        if (t.status === 'claimed') return { bg: sdg.bg + '30', border: sdg.bg, shadow: sdg.bg };
        if (t.status === 'in_progress') return { bg: sdg.bg + '12', border: sdg.bg + '60', shadow: 'transparent' };
        return { bg: 'rgba(255,255,255,0.03)', border: 'rgba(255,255,255,0.10)', shadow: 'transparent' };
    };

    return (
        <ScreenBackground>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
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

                    {/* Score Bar */}
                    <View style={styles.scoreBar}>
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
                            <Text style={styles.scoreValue}>{completedMissions}/15</Text>
                            <Text style={styles.scoreLabel}>Missions</Text>
                        </View>
                        <View style={styles.scoreDivider} />
                        <View style={styles.scoreItem}>
                            <Text style={styles.scoreEmoji}>💎</Text>
                            <Text style={styles.scoreValue}>{game.diamonds || 0}</Text>
                            <Text style={styles.scoreLabel}>Diamonds</Text>
                        </View>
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

                    {/* ═══ MAP ═══ */}
                    <View style={[styles.mapFrame, { width: MAP_W, height: MAP_W }]}>
                        {/* THE MAP ARTWORK */}
                        <Image
                            source={require('../../../../assets/images/territory_map.png')}
                            style={StyleSheet.absoluteFill}
                            resizeMode="cover"
                        />

                        {/* Interactive Pins over Islands */}
                        {game.territories.map((t, i) => {
                            const pin = SHAPES[i];
                            const sdg = SDG_COLORS[t.sdgType] || SDG_COLORS['SDG 13'];
                            const isClaimed = t.status === 'claimed';
                            const isProgress = t.status === 'in_progress';
                            const reqLevel = TERRITORY_DEFS[i]?.requiredLevel || 1;
                            const isLocked = playerLevel < reqLevel;

                            return (
                                <TouchableOpacity
                                    key={t.id}
                                    activeOpacity={isLocked ? 0.9 : 0.7}
                                    onPress={() => handleTerritoryTap(t, i)}
                                    style={[
                                        styles.pinContainer,
                                        {
                                            top: pin.top as any,
                                            left: pin.left as any,
                                            right: pin.right as any,
                                            opacity: isLocked ? 0.7 : 1,
                                        }
                                    ]}
                                >
                                    {/* Ownership Badge */}
                                    {isClaimed && (
                                        <View style={styles.turfBadge}>
                                            <Text style={styles.turfBadgeText}>👑 YOUR TURF</Text>
                                        </View>
                                    )}

                                    {/* The Pin/Marker */}
                                    <View style={[
                                        styles.pinCircle,
                                        {
                                            borderColor: isLocked ? 'rgba(255,255,255,0.3)' : sdg.bg,
                                            backgroundColor: isClaimed ? sdg.bg : 'rgba(15,23,42,0.8)',
                                        }
                                    ]}>
                                        {isLocked ? (
                                            <Text style={styles.pinIcon}>🔒</Text>
                                        ) : (
                                            <Text style={styles.pinEmoji}>{t.emoji}</Text>
                                        )}

                                        {/* Pulse effect for active territory */}
                                        {isProgress && <View style={[styles.pulseCircle, { borderColor: sdg.bg }]} />}
                                    </View>

                                    {/* Label */}
                                    <View style={styles.pinLabel}>
                                        <Text style={[styles.pinName, isClaimed && { color: sdg.bg }]}>{t.name}</Text>

                                        {isLocked ? (
                                            <Text style={styles.competitiveHint}>Score higher to take this turf!</Text>
                                        ) : !isClaimed && (
                                            <Text style={styles.competitiveHint}>Take this turf!</Text>
                                        )}

                                        {/* Mission pips (mini) */}
                                        <View style={styles.regionPips}>
                                            {t.missions.map((m, mi) => (
                                                <View key={mi} style={[styles.pip, {
                                                    backgroundColor: m.completed ? sdg.bg : 'rgba(255,255,255,0.15)',
                                                }]} />
                                            ))}
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}

                        {/* Compass */}
                        <View style={styles.compass}>
                            <Text style={styles.compassN}>N</Text>
                            <Text style={styles.compassArrow}>↑</Text>
                        </View>
                    </View>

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
        paddingHorizontal: MAP_PAD,
        paddingTop: Platform.OS === 'web' ? 16 : 56,
        paddingBottom: 40,
        maxWidth: MAX_MAP_WIDTH + MAP_PAD * 2,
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
    scoreItem: { alignItems: 'center', gap: 2 },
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

    // Map
    mapFrame: {
        position: 'relative',
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        borderWidth: 2,
        borderColor: 'rgba(59,130,246,0.2)',
        marginBottom: 24,
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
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

    // Region content (legacy bits we still might use)
    regionPips: { flexDirection: 'row', gap: 4, marginTop: 4 },
    pip: { width: 6, height: 6, borderRadius: 3 },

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
