/**
 * Leaderboard Screen — Global rankings by territory points
 */
import React, { useEffect, useState } from 'react';
import {
    View, Text, ScrollView, StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import { useAuth } from '../../src/modules/auth';
import { getLeaderboard } from '../../src/modules/game/gameService';
import { COLORS, RADII } from '../../src/shared/theme';
import { ScreenBackground } from '../../src/shared/ScreenBackground';

export default function LeaderboardScreen() {
    const { user } = useAuth();
    const [entries, setEntries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadLeaderboard();
    }, []);

    const loadLeaderboard = async () => {
        setLoading(true);
        try {
            const data = await getLeaderboard();
            setEntries(data);
        } catch (e) {
            console.error('Leaderboard error:', e);
        }
        setLoading(false);
    };

    const medals = ['🥇', '🥈', '🥉'];

    return (
        <ScreenBackground>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    <Text style={styles.title}>🏆 Leaderboard</Text>
                    <Text style={styles.subtitle}>Top Territory Claimers</Text>

                    {loading ? (
                        <View style={styles.loadingCenter}>
                            <ActivityIndicator color={COLORS.primary} size="large" />
                        </View>
                    ) : entries.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyEmoji}>🌍</Text>
                            <Text style={styles.emptyTitle}>No games yet!</Text>
                            <Text style={styles.emptyText}>
                                Play Territory of Care to appear on the leaderboard
                            </Text>
                        </View>
                    ) : (
                        <>
                            {/* Top 3 Podium */}
                            {entries.length >= 3 && (
                                <View style={styles.podium}>
                                    {/* 2nd */}
                                    <View style={styles.podiumSpot}>
                                        <View style={[styles.podiumAvatar, styles.podiumSilver]}>
                                            <Text style={styles.podiumInitial}>
                                                {entries[1]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text style={styles.podiumMedal}>🥈</Text>
                                        <Text style={styles.podiumName} numberOfLines={1}>
                                            {entries[1]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text style={styles.podiumScore}>{entries[1]?.territoryPoints || 0}</Text>
                                        <View style={[styles.podiumBar, styles.podiumBarSilver]} />
                                    </View>

                                    {/* 1st */}
                                    <View style={styles.podiumSpot}>
                                        <View style={[styles.podiumAvatar, styles.podiumGold]}>
                                            <Text style={styles.podiumInitial}>
                                                {entries[0]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text style={styles.podiumMedal}>🥇</Text>
                                        <Text style={[styles.podiumName, { color: COLORS.secondary }]} numberOfLines={1}>
                                            {entries[0]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text style={[styles.podiumScore, { color: COLORS.secondary }]}>
                                            {entries[0]?.territoryPoints || 0}
                                        </Text>
                                        <View style={[styles.podiumBar, styles.podiumBarGold]} />
                                    </View>

                                    {/* 3rd */}
                                    <View style={styles.podiumSpot}>
                                        <View style={[styles.podiumAvatar, styles.podiumBronze]}>
                                            <Text style={styles.podiumInitial}>
                                                {entries[2]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text style={styles.podiumMedal}>🥉</Text>
                                        <Text style={styles.podiumName} numberOfLines={1}>
                                            {entries[2]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text style={styles.podiumScore}>{entries[2]?.territoryPoints || 0}</Text>
                                        <View style={[styles.podiumBar, styles.podiumBarBronze]} />
                                    </View>
                                </View>
                            )}

                            {/* Full list */}
                            <View style={styles.listContainer}>
                                {entries.map((entry, index) => {
                                    const isMe = entry.uid === user?.uid;
                                    return (
                                        <View key={entry.uid} style={[styles.listRow, isMe && styles.listRowMe]}>
                                            <Text style={styles.rank}>
                                                {index < 3 ? medals[index] : `${index + 1}`}
                                            </Text>
                                            <View style={styles.listAvatar}>
                                                <Text style={styles.listInitial}>
                                                    {entry.displayName?.charAt(0) || '?'}
                                                </Text>
                                            </View>
                                            <View style={styles.listInfo}>
                                                <Text style={[styles.listName, isMe && styles.listNameMe]}>
                                                    {entry.displayName || 'Player'}
                                                    {isMe ? ' (You)' : ''}
                                                </Text>
                                                <Text style={styles.listSub}>
                                                    {entry.territoriesClaimed || 0} territories claimed
                                                </Text>
                                            </View>
                                            <Text style={[styles.listPoints, isMe && styles.listPointsMe]}>
                                                {entry.territoryPoints || 0}
                                            </Text>
                                        </View>
                                    );
                                })}
                            </View>
                        </>
                    )}
                </View>
            </ScrollView>
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    scrollView: { flex: 1, zIndex: 10 },
    content: {
        padding: 24, paddingTop: Platform.OS === 'web' ? 16 : 56, paddingBottom: 40,
    },
    title: { fontSize: 28, fontWeight: '800', color: '#FFF', marginBottom: 4 },
    subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 28 },
    loadingCenter: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },

    emptyCard: {
        backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: RADII.xl,
        padding: 40, alignItems: 'center', gap: 12,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    emptyEmoji: { fontSize: 48 },
    emptyTitle: { fontSize: 20, fontWeight: '800', color: '#FFF' },
    emptyText: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },

    podium: {
        flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end',
        marginBottom: 32, gap: 12,
    },
    podiumSpot: { alignItems: 'center', flex: 1 },
    podiumAvatar: {
        width: 52, height: 52, borderRadius: 26,
        alignItems: 'center', justifyContent: 'center', borderWidth: 3,
    },
    podiumGold: { borderColor: '#FFC857', backgroundColor: 'rgba(255,200,87,0.15)' },
    podiumSilver: { borderColor: '#94A3B8', backgroundColor: 'rgba(148,163,184,0.15)' },
    podiumBronze: { borderColor: '#CD7F32', backgroundColor: 'rgba(205,127,50,0.15)' },
    podiumInitial: { fontSize: 22, fontWeight: '800', color: '#FFF' },
    podiumMedal: { fontSize: 20, marginTop: 4 },
    podiumName: { fontSize: 13, fontWeight: '700', color: '#FFF', marginTop: 4 },
    podiumScore: { fontSize: 16, fontWeight: '800', color: COLORS.textSecondary },
    podiumBar: { width: '100%', borderRadius: 8, marginTop: 8 },
    podiumBarGold: { height: 60, backgroundColor: 'rgba(255,200,87,0.2)' },
    podiumBarSilver: { height: 40, backgroundColor: 'rgba(148,163,184,0.15)' },
    podiumBarBronze: { height: 28, backgroundColor: 'rgba(205,127,50,0.15)' },

    listContainer: { gap: 6 },
    listRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: RADII.lg,
        padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)',
    },
    listRowMe: {
        backgroundColor: 'rgba(59,130,246,0.08)',
        borderColor: 'rgba(59,130,246,0.15)',
    },
    rank: { fontSize: 16, fontWeight: '700', color: COLORS.textMuted, width: 28, textAlign: 'center' },
    listAvatar: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center', justifyContent: 'center',
    },
    listInitial: { fontSize: 16, fontWeight: '700', color: '#FFF' },
    listInfo: { flex: 1 },
    listName: { fontSize: 15, fontWeight: '600', color: '#FFF' },
    listNameMe: { color: COLORS.primary },
    listSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
    listPoints: { fontSize: 18, fontWeight: '800', color: COLORS.textSecondary },
    listPointsMe: { color: COLORS.primary },
});
