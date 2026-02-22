/**
 * Leaderboard Screen — Global rankings by territory points
 */
import React, { useEffect, useState } from 'react';
import {
    View, Text, ScrollView, ActivityIndicator, Platform,
} from 'react-native';
import { useAuth } from '../../src/modules/auth';
import { getLeaderboard } from '../../src/modules/game/gameService';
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
                                        <View className="w-[52px] h-[52px] rounded-full items-center justify-center border-[3px] border-slate-400 bg-slate-400/15">
                                            <Text className="text-[22px] font-extrabold text-white">
                                                {entries[1]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text className="text-xl mt-1">🥈</Text>
                                        <Text className="text-[13px] font-bold text-white mt-1" numberOfLines={1}>
                                            {entries[1]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text className="text-base font-extrabold text-text-secondary">
                                            {entries[1]?.territoryPoints || 0}
                                        </Text>
                                        <View className="w-full h-10 rounded-lg mt-2 bg-slate-400/15" />
                                    </View>

                                    <View className="items-center flex-1">
                                        <View className="w-[52px] h-[52px] rounded-full items-center justify-center border-[3px] border-secondary bg-secondary/15">
                                            <Text className="text-[22px] font-extrabold text-white">
                                                {entries[0]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text className="text-xl mt-1">🥇</Text>
                                        <Text className="text-[13px] font-bold text-secondary mt-1" numberOfLines={1}>
                                            {entries[0]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text className="text-base font-extrabold text-secondary">
                                            {entries[0]?.territoryPoints || 0}
                                        </Text>
                                        <View className="w-full h-[60px] rounded-lg mt-2 bg-secondary/20" />
                                    </View>

                                    <View className="items-center flex-1">
                                        <View className="w-[52px] h-[52px] rounded-full items-center justify-center border-[3px] border-amber-700 bg-amber-700/15">
                                            <Text className="text-[22px] font-extrabold text-white">
                                                {entries[2]?.displayName?.charAt(0) || '?'}
                                            </Text>
                                        </View>
                                        <Text className="text-xl mt-1">🥉</Text>
                                        <Text className="text-[13px] font-bold text-white mt-1" numberOfLines={1}>
                                            {entries[2]?.displayName?.split(' ')[0] || 'Player'}
                                        </Text>
                                        <Text className="text-base font-extrabold text-text-secondary">
                                            {entries[2]?.territoryPoints || 0}
                                        </Text>
                                        <View className="w-full h-7 rounded-lg mt-2 bg-amber-700/15" />
                                    </View>
                                </View>
                            )}

                            <View className="gap-1.5">
                                {entries.map((entry, index) => {
                                    const isMe = entry.uid === user?.uid;
                                    return (
                                        <View
                                            key={entry.uid}
                                            className={`flex-row items-center gap-3 rounded-2xl p-3.5 border ${
                                                isMe ? 'bg-primary/10 border-primary/15' : 'bg-white/[0.05] border-white/[0.04]'
                                            }`}
                                        >
                                            <Text className="text-base font-bold text-muted w-7 text-center">
                                                {index < 3 ? medals[index] : `${index + 1}`}
                                            </Text>
                                            <View className="w-[38px] h-[38px] rounded-full bg-white/10 items-center justify-center">
                                                <Text className="text-base font-bold text-white">
                                                    {entry.displayName?.charAt(0) || '?'}
                                                </Text>
                                            </View>
                                            <View className="flex-1">
                                                <Text
                                                    className={`text-[15px] font-semibold ${isMe ? 'text-primary' : 'text-white'}`}
                                                >
                                                    {entry.displayName || 'Player'}
                                                    {isMe ? ' (You)' : ''}
                                                </Text>
                                                <Text className="text-[11px] text-muted mt-0.5">
                                                    {entry.territoriesClaimed || 0} territories claimed
                                                </Text>
                                            </View>
                                            <Text
                                                className={`text-lg font-extrabold ${isMe ? 'text-primary' : 'text-text-secondary'}`}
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
