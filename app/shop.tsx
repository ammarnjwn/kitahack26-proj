/**
 * Shop Screen — Buy hints & power‑ups with diamonds 💎
 */
import React, { useState, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView,
    Platform, Alert, ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../src/modules/auth';
import { loadOrCreateGame, buyShopItem } from '../src/modules/game/gameService';
import { GameState, SHOP_ITEMS, ShopItem } from '../src/modules/game/types';
import { ScreenBackground } from '../src/shared/ScreenBackground';

export default function ShopScreen() {
    const { user } = useAuth();
    const [game, setGame] = useState<GameState | null>(null);
    const [loading, setLoading] = useState(true);
    const [buying, setBuying] = useState<string | null>(null);

    const loadGame = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try { setGame(await loadOrCreateGame(user.uid)); }
        catch { Alert.alert('Error', 'Could not load game data.'); }
        setLoading(false);
    };

    useFocusEffect(useCallback(() => { loadGame(); }, [user?.uid]));

    const handleBuy = async (item: ShopItem) => {
        if (!user?.uid || !game) return;
        if ((game.diamonds || 0) < item.price) {
            Alert.alert('💎 Not Enough Diamonds', `You need ${item.price} diamonds but only have ${game.diamonds || 0}.\n\nComplete missions to earn more!`);
            return;
        }
        Alert.alert(
            `Buy ${item.emoji} ${item.name}?`,
            `This costs ${item.price} 💎\n\n${item.description}`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Buy', onPress: async () => {
                        setBuying(item.id);
                        try {
                            setGame(await buyShopItem(user.uid, game, item.id));
                            Alert.alert('✅ Purchased!', `${item.emoji} ${item.name} added to your inventory!`);
                        } catch (e: any) {
                            Alert.alert('Error', e.message);
                        }
                        setBuying(null);
                    }
                },
            ]
        );
    };

    if (loading || !game) {
        return (
            <ScreenBackground>
                <View className="flex-1 items-center justify-center gap-4 z-10">
                    <ActivityIndicator color="#FFC107" size="large" />
                    <Text className="text-white/50 text-[15px]">Loading shop...</Text>
                </View>
            </ScreenBackground>
        );
    }

    const inventory = game.inventory || {};

    return (
        <ScreenBackground>
            <ScrollView className="flex-1 z-10" showsVerticalScrollIndicator={false}>
                <View
                    className="px-4 pb-10"
                    style={{ paddingTop: Platform.OS === 'web' ? 16 : 56 }}
                >
                    <View className="flex-row justify-between items-center mb-5">
                        <TouchableOpacity
                            className="w-[42px] h-[42px] rounded-full bg-white/10 items-center justify-center border border-white/10"
                            onPress={() => router.back()}
                        >
                            <Text className="text-white text-[26px] font-light mt-[-2px]">‹</Text>
                        </TouchableOpacity>
                        <Text className="text-xl font-extrabold text-white">💎 Power‑Up Shop</Text>
                        <View className="bg-violet-500/20 px-3 py-1.5 rounded-[14px] border border-violet-500/30">
                            <Text className="text-[#C4B5FD] text-[13px] font-extrabold">💎 {game.diamonds || 0}</Text>
                        </View>
                    </View>

                    <View className="bg-violet-500/10 rounded-2xl p-5 mb-5 border border-violet-500/20">
                        <View className="flex-row items-center gap-4 mb-2.5">
                            <Text className="text-4xl">💎</Text>
                            <View className="flex-1">
                                <Text className="text-white/50 text-xs font-semibold uppercase tracking-wider">
                                    Your Diamonds
                                </Text>
                                <Text className="text-[#C4B5FD] text-3xl font-black">
                                    {(game.diamonds || 0).toLocaleString()}
                                </Text>
                            </View>
                        </View>
                        <Text className="text-white/30 text-xs leading-[18px] italic">
                            Earn diamonds by completing missions! ⭐×5💎 per star • +50💎 per level up
                        </Text>
                    </View>

                    {Object.keys(inventory).some(k => inventory[k] > 0) && (
                        <View className="mb-5">
                            <Text className="text-white text-lg font-extrabold mb-3.5">🎒 Your Inventory</Text>
                            <View className="flex-row flex-wrap gap-2.5">
                                {SHOP_ITEMS.filter(item => (inventory[item.id] || 0) > 0).map(item => (
                                    <View
                                        key={item.id}
                                        className="flex-row items-center gap-1.5 bg-white/10 px-3.5 py-2 rounded-full border border-white/10"
                                    >
                                        <Text className="text-lg">{item.emoji}</Text>
                                        <Text className="text-white text-sm font-bold">×{inventory[item.id]}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    <Text className="text-white text-lg font-extrabold mb-3.5">🛒 Available Items</Text>
                    {SHOP_ITEMS.map(item => {
                        const canAfford = (game.diamonds || 0) >= item.price;
                        const owned = inventory[item.id] || 0;
                        const isBuying = buying === item.id;

                        return (
                            <View
                                key={item.id}
                                className={`bg-white/[0.04] rounded-2xl p-4 mb-3.5 border border-white/10 ${!canAfford ? 'opacity-60' : ''}`}
                            >
                                <View className="flex-row gap-3.5 mb-3.5">
                                    <View className="w-14 h-14 rounded-xl bg-white/10 items-center justify-center">
                                        <Text className="text-[28px]">{item.emoji}</Text>
                                    </View>
                                    <View className="flex-1 gap-0.5">
                                        <Text className="text-white text-base font-extrabold">{item.name}</Text>
                                        <Text className="text-amber-400 text-xs font-bold">{item.effect}</Text>
                                        <Text className="text-white/40 text-xs leading-[18px]">{item.description}</Text>
                                    </View>
                                </View>
                                <View className="flex-row items-center gap-2.5">
                                    {owned > 0 && (
                                        <View className="bg-accent/15 px-2.5 py-1 rounded-[10px] border border-accent/30">
                                            <Text className="text-accent text-[11px] font-bold">Owned: {owned}</Text>
                                        </View>
                                    )}
                                    <View className="flex-1" />
                                    <TouchableOpacity
                                        className={`min-w-[90px] px-5 py-2.5 rounded-[14px] items-center ${canAfford ? 'bg-secondary' : 'bg-white/10'}`}
                                        onPress={() => handleBuy(item)}
                                        disabled={isBuying}
                                        activeOpacity={canAfford ? 0.7 : 1}
                                    >
                                        {isBuying ? (
                                            <ActivityIndicator size="small" color="#1A1D2E" />
                                        ) : (
                                            <Text
                                                className={`text-sm font-black ${canAfford ? 'text-slate-800' : 'text-white/40'}`}
                                            >
                                                💎 {item.price}
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    })}

                    <View className="h-10" />
                </View>
            </ScrollView>
        </ScreenBackground>
    );
}
