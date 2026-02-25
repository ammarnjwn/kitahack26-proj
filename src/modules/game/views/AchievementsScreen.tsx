import React, { useState, useCallback } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import { loadOrCreateGame } from '../gameService';
import { ACHIEVEMENTS, GameState, AchievementDef } from '../types';
import { ScreenBackground } from '../../../shared/ScreenBackground';

type CategoryKey = AchievementDef['category'];
const CATEGORY_LABELS: Record<CategoryKey, { label: string; icon: string }> = {
    missions:     { label: 'Missions',     icon: '🎯' },
    territories:  { label: 'Territories',  icon: '🗺️' },
    leveling:     { label: 'Leveling',     icon: '⭐' },
    score:        { label: 'Score',        icon: '🔥' },
    social:       { label: 'Social',       icon: '🤝' },
    collection:   { label: 'Collection',   icon: '💎' },
};

const CATEGORY_ORDER: CategoryKey[] = ['missions', 'territories', 'leveling', 'score', 'social', 'collection'];

export default function AchievementsScreen() {
    const { user } = useAuth();
    const [game, setGame] = useState<GameState | null>(null);
    const [activeCategory, setActiveCategory] = useState<CategoryKey | 'all'>('all');

    useFocusEffect(useCallback(() => {
        if (!user?.uid) return;
        loadOrCreateGame(user.uid).then(setGame);
    }, [user?.uid]));

    const unlocked = game?.achievements ?? {};
    const totalUnlocked = Object.keys(unlocked).length;
    const totalDiamondsEarned = ACHIEVEMENTS
        .filter(a => unlocked[a.id])
        .reduce((s, a) => s + a.diamondReward, 0);

    const filtered = activeCategory === 'all'
        ? ACHIEVEMENTS
        : ACHIEVEMENTS.filter(a => a.category === activeCategory);

    const grouped = CATEGORY_ORDER
        .map(cat => ({
            cat,
            ...CATEGORY_LABELS[cat],
            items: filtered.filter(a => a.category === cat),
        }))
        .filter(g => g.items.length > 0);

    return (
        <ScreenBackground>
            <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                            <Text style={styles.backArrow}>‹</Text>
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Achievements</Text>
                        <View style={styles.backBtn} />
                    </View>

                    {/* Summary card */}
                    <View style={styles.summaryCard}>
                        <View style={styles.summaryRow}>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryValue}>{totalUnlocked}/{ACHIEVEMENTS.length}</Text>
                                <Text style={styles.summaryLabel}>Unlocked</Text>
                            </View>
                            <View style={styles.summaryDivider} />
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryValue}>💎 {totalDiamondsEarned}</Text>
                                <Text style={styles.summaryLabel}>Diamonds Earned</Text>
                            </View>
                        </View>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, {
                                width: `${(totalUnlocked / ACHIEVEMENTS.length) * 100}%` as `${number}%`,
                            }]} />
                        </View>
                    </View>

                    {/* Category filter chips */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipRow}>
                        <TouchableOpacity
                            style={[styles.chip, activeCategory === 'all' && styles.chipActive]}
                            onPress={() => setActiveCategory('all')}
                        >
                            <Text style={[styles.chipText, activeCategory === 'all' && styles.chipTextActive]}>All</Text>
                        </TouchableOpacity>
                        {CATEGORY_ORDER.map(cat => (
                            <TouchableOpacity
                                key={cat}
                                style={[styles.chip, activeCategory === cat && styles.chipActive]}
                                onPress={() => setActiveCategory(cat)}
                            >
                                <Text style={[styles.chipText, activeCategory === cat && styles.chipTextActive]}>
                                    {CATEGORY_LABELS[cat].icon} {CATEGORY_LABELS[cat].label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {/* Achievement list */}
                    {grouped.map(group => (
                        <View key={group.cat} style={styles.group}>
                            {activeCategory === 'all' && (
                                <Text style={styles.groupTitle}>{group.icon} {group.label}</Text>
                            )}
                            {group.items.map(a => {
                                const isUnlocked = !!unlocked[a.id];
                                const ts = unlocked[a.id];
                                return (
                                    <View key={a.id} style={[styles.card, isUnlocked && styles.cardUnlocked]}>
                                        <View style={[styles.iconBox, isUnlocked ? styles.iconBoxUnlocked : styles.iconBoxLocked]}>
                                            <Text style={styles.icon}>{isUnlocked ? a.icon : '🔒'}</Text>
                                        </View>
                                        <View style={styles.cardBody}>
                                            <Text style={[styles.cardName, !isUnlocked && styles.cardNameLocked]}>{a.name}</Text>
                                            <Text style={styles.cardDesc}>{a.description}</Text>
                                            {isUnlocked && ts && (
                                                <Text style={styles.cardDate}>
                                                    Unlocked {formatRelative(ts)}
                                                </Text>
                                            )}
                                        </View>
                                        <View style={[styles.rewardBadge, isUnlocked ? styles.rewardBadgeUnlocked : styles.rewardBadgeLocked]}>
                                            <Text style={styles.rewardIcon}>💎</Text>
                                            <Text style={[styles.rewardText, isUnlocked && styles.rewardTextUnlocked]}>
                                                +{a.diamondReward}
                                            </Text>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    ))}

                    <View style={{ height: 40 }} />
                </View>
            </ScrollView>
        </ScreenBackground>
    );
}

function formatRelative(ts: number): string {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'yesterday';
    if (days < 30) return `${days}d ago`;
    return new Date(ts).toLocaleDateString();
}

const styles = StyleSheet.create({
    scroll: { flex: 1, zIndex: 10 },
    container: {
        padding: 20,
        paddingTop: Platform.OS === 'web' ? 16 : 54,
        maxWidth: 600,
        alignSelf: 'center',
        width: '100%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    backArrow: { color: '#fff', fontSize: 24, fontWeight: '700', marginTop: -2 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 0.5 },

    // Summary
    summaryCard: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 18,
        padding: 18,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryValue: { color: '#fff', fontSize: 22, fontWeight: '900' },
    summaryLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 11, fontWeight: '600', marginTop: 4 },
    summaryDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.1)' },
    progressTrack: {
        height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden',
    },
    progressFill: {
        height: '100%', borderRadius: 3, backgroundColor: '#FFC107',
    },

    // Chips
    chipScroll: { marginBottom: 18 },
    chipRow: { gap: 8, paddingRight: 12 },
    chip: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    chipActive: {
        backgroundColor: 'rgba(255,193,7,0.15)',
        borderColor: 'rgba(255,193,7,0.4)',
    },
    chipText: { color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: '700' },
    chipTextActive: { color: '#FFC107' },

    // Groups
    group: { marginBottom: 12 },
    groupTitle: {
        color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: '800',
        letterSpacing: 0.5, marginBottom: 10, textTransform: 'uppercase',
    },

    // Cards
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        gap: 12,
    },
    cardUnlocked: {
        backgroundColor: 'rgba(255,193,7,0.06)',
        borderColor: 'rgba(255,193,7,0.15)',
    },
    iconBox: {
        width: 46, height: 46, borderRadius: 14,
        alignItems: 'center', justifyContent: 'center',
    },
    iconBoxUnlocked: { backgroundColor: 'rgba(255,193,7,0.15)' },
    iconBoxLocked: { backgroundColor: 'rgba(255,255,255,0.06)' },
    icon: { fontSize: 22 },
    cardBody: { flex: 1 },
    cardName: { color: '#fff', fontSize: 15, fontWeight: '800', marginBottom: 2 },
    cardNameLocked: { color: 'rgba(255,255,255,0.4)' },
    cardDesc: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '500' },
    cardDate: { color: 'rgba(255,193,7,0.6)', fontSize: 10, fontWeight: '600', marginTop: 3 },
    rewardBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
    },
    rewardBadgeUnlocked: { backgroundColor: 'rgba(255,193,7,0.12)' },
    rewardBadgeLocked: { backgroundColor: 'rgba(255,255,255,0.06)' },
    rewardIcon: { fontSize: 13 },
    rewardText: { color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: '800' },
    rewardTextUnlocked: { color: '#FFC107' },
});
