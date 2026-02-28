/**
 * Leaderboard Screen — Global rankings by territory points
 */
import React, { useEffect, useState } from 'react';
import {
    View, Text, ScrollView, ActivityIndicator, Platform, TouchableOpacity, Alert,
} from 'react-native';
import { useAuth } from '../../src/modules/auth';
import { getLeaderboard, resetGame } from '../../src/modules/game/gameService';
import { PLAYER_COLORS } from '../../src/modules/game/types';
import { ScreenBackground } from '../../src/shared/ScreenBackground';

/** Player color by rank: 1st red, 2nd blue, 3rd green, 4th purple; 5+ use gray */
function getLeaderboardColor(index: number): string {
    if (index < PLAYER_COLORS.length) return PLAYER_COLORS[index];
    return '#6B7280';
}

export default function LeaderboardScreen() {
    const { user } = useAuth();
    const [entries, setEntries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [resetting, setResetting] = useState(false);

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

    const handleResetProgress = () => {
        if (!user?.uid) return;
        Alert.alert(
            'Reset progress',
            'This will clear all your territories, scores, and progress. You will start from the beginning. Continue?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: async () => {
                        setResetting(true);
                        try {
                            await resetGame(user.uid);
                            await loadLeaderboard();
                            Alert.alert('Done', 'Your progress has been reset. Open the map to start fresh.');
                        } catch (e: any) {
                            Alert.alert('Error', e.message || 'Failed to reset progress');
                        }
                        setResetting(false);
                    },
                },
            ]
        );
    };

    const medals = ['🥇', '🥈', '🥉'];

    return (
        <ScreenBackground>
            <ScrollView className="flex-1 z-10" showsVerticalScrollIndicator={false}>
                <View
                    className="p-6 pb-10"
                    style={{ paddingTop: Platform.OS === 'web' ? 16 : 56 }}
                >
                    <Text className="text-[28px] font-extrabold text-white mb-1">
                        🏆 Leaderboard
                    </Text>
                    <Text className="text-sm text-text-secondary mb-7">
                        Top Territory Claimers
                    </Text>

                    <TouchableOpacity
                        onPress={handleResetProgress}
                        disabled={resetting || !user}
                        className="self-start flex-row items-center gap-2 rounded-xl px-4 py-2.5 mb-4 border border-red-500/40 bg-red-500/10"
                    >
                        {resetting ? (
                            <ActivityIndicator size="small" color="#ef4444" />
                        ) : (
                            <Text className="text-base text-red-400 font-semibold">Reset my progress</Text>
                        )}
                    </TouchableOpacity>

                    {loading ? (
                        <View className="items-center justify-center mt-14">
                            <ActivityIndicator color="#3B82F6" size="large" />
                        </View>
                    ) : entries.length === 0 ? (
                        <View className="bg-white/[0.06] rounded-2xl p-10 items-center gap-3 border border-white/[0.06]">
                            <Text className="text-5xl">🌍</Text>
                            <Text className="text-xl font-extrabold text-white">
                                No games yet!
                            </Text>
                            <Text className="text-sm text-muted text-center">
                                Play Territory of Care to appear on the leaderboard
                            </Text>
                        </View>
                    ) : (
                        <>
                            {entries.length >= 3 && (
                                <View className="flex-row justify-center items-end mb-8 gap-3">
                                    <View className="items-center flex-1">
                                        <View
                                            className="w-[52px] h-[52px] rounded-full items-center justify-center border-[3px]"
                                            style={{ borderColor: getLeaderboardColor(1), backgroundColor: `${getLeaderboardColor(1)}20` }}
                                        >
                                            <Text className="text-[22px] font-extrabold text-white">
                                                {entries[1]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text className="text-xl mt-1">🥈</Text>
                                        <Text className="text-[13px] font-bold text-white mt-1" numberOfLines={1} style={{ color: getLeaderboardColor(1) }}>
                                            {entries[1]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text className="text-base font-extrabold text-text-secondary">
                                            {entries[1]?.territoryPoints || 0}
                                        </Text>
                                        <View className="w-full h-10 rounded-lg mt-2" style={{ backgroundColor: `${getLeaderboardColor(1)}20` }} />
                                    </View>

                                    <View className="items-center flex-1">
                                        <View
                                            className="w-[52px] h-[52px] rounded-full items-center justify-center border-[3px]"
                                            style={{ borderColor: getLeaderboardColor(0), backgroundColor: `${getLeaderboardColor(0)}20` }}
                                        >
                                            <Text className="text-[22px] font-extrabold text-white">
                                                {entries[0]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text className="text-xl mt-1">🥇</Text>
                                        <Text className="text-[13px] font-bold mt-1" numberOfLines={1} style={{ color: getLeaderboardColor(0) }}>
                                            {entries[0]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text className="text-base font-extrabold text-text-secondary" style={{ color: getLeaderboardColor(0) }}>
                                            {entries[0]?.territoryPoints || 0}
                                        </Text>
                                        <View className="w-full h-[60px] rounded-lg mt-2" style={{ backgroundColor: `${getLeaderboardColor(0)}25` }} />
                                    </View>

                                    <View className="items-center flex-1">
                                        <View
                                            className="w-[52px] h-[52px] rounded-full items-center justify-center border-[3px]"
                                            style={{ borderColor: getLeaderboardColor(2), backgroundColor: `${getLeaderboardColor(2)}20` }}
                                        >
                                            <Text className="text-[22px] font-extrabold text-white">
                                                {entries[2]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text className="text-xl mt-1">🥉</Text>
                                        <Text className="text-[13px] font-bold text-white mt-1" numberOfLines={1} style={{ color: getLeaderboardColor(2) }}>
                                            {entries[2]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text className="text-base font-extrabold text-text-secondary">
                                            {entries[2]?.territoryPoints || 0}
                                        </Text>
                                        <View className="w-full h-7 rounded-lg mt-2" style={{ backgroundColor: `${getLeaderboardColor(2)}20` }} />
                                    </View>
                                </View>
                            )}

                            <View className="gap-1.5">
                                {entries.map((entry, index) => {
                                    const isMe = entry.uid === user?.uid;
                                    const playerColor = getLeaderboardColor(index);
                                    return (
                                        <View
                                            key={entry.uid}
                                            className="flex-row items-center gap-3 rounded-2xl p-3.5 border"
                                            style={{
                                                backgroundColor: isMe ? `${playerColor}18` : 'rgba(255,255,255,0.05)',
                                                borderColor: isMe ? `${playerColor}40` : 'rgba(255,255,255,0.04)',
                                            }}
                                        >
                                            <Text className="text-base font-bold text-muted w-7 text-center">
                                                {index < 3 ? medals[index] : `${index + 1}`}
                                            </Text>
                                            <View
                                                className="w-[38px] h-[38px] rounded-full items-center justify-center"
                                                style={{ backgroundColor: `${playerColor}30` }}
                                            >
                                                <Text className="text-base font-bold text-white">
                                                    {entry.displayName?.charAt(0) || '?'}
                                                </Text>
                                            </View>
                                            <View className="flex-1">
                                                <Text
                                                    className="text-[15px] font-semibold"
                                                    style={{ color: isMe ? playerColor : '#fff' }}
                                                >
                                                    {entry.displayName || 'Player'}
                                                    {isMe ? ' (You)' : ''}
                                                </Text>
                                                <Text className="text-[11px] text-muted mt-0.5">
                                                    {entry.territoriesClaimed || 0} territories claimed
                                                </Text>
                                            </View>
                                            <Text
                                                className="text-lg font-extrabold"
                                                style={{ color: isMe ? playerColor : '#94a3b8' }}
                                            >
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
