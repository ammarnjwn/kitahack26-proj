/**
 * Shop Screen — Buy hints & power‑ups with diamonds 💎
 */
import React, { useState, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView,
    StyleSheet, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../src/modules/auth';
import { loadOrCreateGame, buyShopItem } from '../src/modules/game/gameService';
import { GameState, SHOP_ITEMS, ShopItem, LEVEL_TITLES } from '../src/modules/game/types';
import { RADII } from '../src/shared/theme';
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
                <View style={styles.loadingCenter}>
                    <ActivityIndicator color="#FFC107" size="large" />
                    <Text style={styles.loadingText}>Loading shop...</Text>
                </View>
            </ScreenBackground>
        );
    }

    const inventory = game.inventory || {};

    return (
        <ScreenBackground>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.headerBtn} onPress={() => router.back()}>
                            <Text style={styles.backArrow}>‹</Text>
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>💎 Power‑Up Shop</Text>
                        <View style={styles.diamondBadge}>
                            <Text style={styles.diamondBadgeText}>💎 {game.diamonds || 0}</Text>
                        </View>
                    </View>

                    {/* Diamond wallet card */}
                    <View style={styles.walletCard}>
                        <View style={styles.walletTop}>
                            <Text style={styles.walletEmoji}>💎</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.walletLabel}>Your Diamonds</Text>
                                <Text style={styles.walletValue}>{(game.diamonds || 0).toLocaleString()}</Text>
                            </View>
                        </View>
                        <Text style={styles.walletHint}>
                            Earn diamonds by completing missions! ⭐×5💎 per star • +50💎 per level up
                        </Text>
                    </View>

                    {/* Inventory */}
                    {Object.keys(inventory).some(k => inventory[k] > 0) && (
                        <View style={styles.inventorySection}>
                            <Text style={styles.sectionTitle}>🎒 Your Inventory</Text>
                            <View style={styles.inventoryRow}>
                                {SHOP_ITEMS.filter(item => (inventory[item.id] || 0) > 0).map(item => (
                                    <View key={item.id} style={styles.inventoryChip}>
                                        <Text style={styles.inventoryChipEmoji}>{item.emoji}</Text>
                                        <Text style={styles.inventoryChipText}>×{inventory[item.id]}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* Shop Items */}
                    <Text style={styles.sectionTitle}>🛒 Available Items</Text>
                    {SHOP_ITEMS.map(item => {
                        const canAfford = (game.diamonds || 0) >= item.price;
                        const owned = inventory[item.id] || 0;
                        const isBuying = buying === item.id;

                        return (
                            <View key={item.id} style={[styles.itemCard, !canAfford && styles.itemCardDim]}>
                                <View style={styles.itemTop}>
                                    <View style={styles.itemEmojiWrap}>
                                        <Text style={styles.itemEmoji}>{item.emoji}</Text>
                                    </View>
                                    <View style={styles.itemInfo}>
                                        <Text style={styles.itemName}>{item.name}</Text>
                                        <Text style={styles.itemEffect}>{item.effect}</Text>
                                        <Text style={styles.itemDesc}>{item.description}</Text>
                                    </View>
                                </View>
                                <View style={styles.itemBottom}>
                                    {owned > 0 && (
                                        <View style={styles.ownedBadge}>
                                            <Text style={styles.ownedBadgeText}>Owned: {owned}</Text>
                                        </View>
                                    )}
                                    <View style={{ flex: 1 }} />
                                    <TouchableOpacity
                                        style={[styles.buyBtn, !canAfford && styles.buyBtnDisabled]}
                                        onPress={() => handleBuy(item)}
                                        disabled={isBuying}
                                        activeOpacity={canAfford ? 0.7 : 1}
                                    >
                                        {isBuying ? (
                                            <ActivityIndicator size="small" color="#1A1D2E" />
                                        ) : (
                                            <Text style={[styles.buyBtnText, !canAfford && styles.buyBtnTextDisabled]}>
                                                💎 {item.price}
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    })}

                    <View style={{ height: 40 }} />
                </View>
            </ScrollView>
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    scrollView: { flex: 1, zIndex: 10 },
    content: { paddingHorizontal: 16, paddingTop: Platform.OS === 'web' ? 16 : 56, paddingBottom: 40 },
    loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, zIndex: 10 },
    loadingText: { color: 'rgba(255,255,255,0.5)', fontSize: 15 },

    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    headerBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    backArrow: { color: '#FFF', fontSize: 26, fontWeight: '300', marginTop: -2 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#FFF' },
    diamondBadge: {
        backgroundColor: 'rgba(139,92,246,0.2)', paddingHorizontal: 12, paddingVertical: 6,
        borderRadius: 14, borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
    },
    diamondBadgeText: { color: '#C4B5FD', fontSize: 13, fontWeight: '800' },

    // Wallet card
    walletCard: {
        backgroundColor: 'rgba(139,92,246,0.1)', borderRadius: RADII.xl,
        padding: 20, marginBottom: 20,
        borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    },
    walletTop: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 10 },
    walletEmoji: { fontSize: 36 },
    walletLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
    walletValue: { color: '#C4B5FD', fontSize: 32, fontWeight: '900' },
    walletHint: { color: 'rgba(255,255,255,0.3)', fontSize: 12, lineHeight: 18, fontStyle: 'italic' },

    // Inventory
    inventorySection: { marginBottom: 20 },
    sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: '800', marginBottom: 14 },
    inventoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    inventoryChip: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 8,
        borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    inventoryChipEmoji: { fontSize: 18 },
    inventoryChipText: { color: '#FFF', fontSize: 14, fontWeight: '700' },

    // Shop items
    itemCard: {
        backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADII.xl,
        padding: 18, marginBottom: 14,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    },
    itemCardDim: { opacity: 0.6 },
    itemTop: { flexDirection: 'row', gap: 14, marginBottom: 14 },
    itemEmojiWrap: {
        width: 56, height: 56, borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center',
    },
    itemEmoji: { fontSize: 28 },
    itemInfo: { flex: 1, gap: 3 },
    itemName: { color: '#FFF', fontSize: 16, fontWeight: '800' },
    itemEffect: { color: '#FFC107', fontSize: 12, fontWeight: '700' },
    itemDesc: { color: 'rgba(255,255,255,0.4)', fontSize: 12, lineHeight: 18 },
    itemBottom: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    ownedBadge: {
        backgroundColor: 'rgba(16,185,129,0.15)', paddingHorizontal: 10, paddingVertical: 4,
        borderRadius: 10, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)',
    },
    ownedBadgeText: { color: '#10B981', fontSize: 11, fontWeight: '700' },
    buyBtn: {
        backgroundColor: '#FFC107', paddingHorizontal: 20, paddingVertical: 10,
        borderRadius: 14, minWidth: 90, alignItems: 'center',
    },
    buyBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.08)' },
    buyBtnText: { color: '#1A1D2E', fontSize: 14, fontWeight: '900' },
    buyBtnTextDisabled: { color: 'rgba(255,255,255,0.4)' },
});
