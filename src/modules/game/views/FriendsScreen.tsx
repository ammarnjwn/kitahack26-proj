import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, ScrollView,
    StyleSheet, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import {
    getFriendsList, getIncomingRequests, searchUsers, sendFriendRequest,
    acceptFriendRequest, declineFriendRequest, removeFriend,
    subscribeToIncomingRequests,
    FriendProfile, FriendRequest,
} from '../friendService';
import { ScreenBackground } from '../../../shared/ScreenBackground';

type Tab = 'friends' | 'requests' | 'search';

export default function FriendsScreen() {
    const { user } = useAuth();
    const [tab, setTab] = useState<Tab>('friends');
    const [friends, setFriends] = useState<FriendProfile[]>([]);
    const [requests, setRequests] = useState<FriendRequest[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState<FriendProfile[]>([]);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const loadFriends = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try {
            const [f, r] = await Promise.all([
                getFriendsList(user.uid),
                getIncomingRequests(user.uid),
            ]);
            setFriends(f);
            setRequests(r);
        } catch {}
        setLoading(false);
    };

    useFocusEffect(useCallback(() => { loadFriends(); }, [user?.uid]));

    // Live subscription for incoming requests
    useEffect(() => {
        if (!user?.uid) return;
        const unsub = subscribeToIncomingRequests(user.uid, setRequests);
        return () => unsub();
    }, [user?.uid]);

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [searchLoading, setSearchLoading] = useState(false);

    // Auto-search with debounce as user types
    useEffect(() => {
        if (!user?.uid || !searchTerm.trim()) {
            setSearchResults([]);
            return;
        }
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(async () => {
            setSearchLoading(true);
            try {
                const results = await searchUsers(searchTerm.trim(), user.uid);
                setSearchResults(results);
            } catch {}
            setSearchLoading(false);
        }, 400);
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    }, [searchTerm, user?.uid]);

    const handleSearch = async () => {
        if (!user?.uid || !searchTerm.trim()) return;
        setSearchLoading(true);
        try {
            const results = await searchUsers(searchTerm.trim(), user.uid);
            setSearchResults(results);
        } catch {}
        setSearchLoading(false);
    };

    const handleSendRequest = async (toUid: string, toName: string) => {
        if (!user?.uid) return;
        setActionLoading(toUid);
        try {
            await sendFriendRequest(user.uid, user.displayName || 'Player', toUid, toName);
            Alert.alert('Sent!', `Friend request sent to ${toName}`);
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setActionLoading(null);
    };

    const handleAccept = async (fromUid: string) => {
        if (!user?.uid) return;
        setActionLoading(fromUid);
        try {
            await acceptFriendRequest(fromUid, user.uid);
            await loadFriends();
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setActionLoading(null);
    };

    const handleDecline = async (fromUid: string) => {
        if (!user?.uid) return;
        setActionLoading(fromUid);
        try {
            await declineFriendRequest(fromUid, user.uid);
            setRequests(prev => prev.filter(r => r.from !== fromUid));
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setActionLoading(null);
    };

    const handleRemove = (friendUid: string, friendName: string) => {
        Alert.alert(
            'Remove Friend',
            `Remove ${friendName} from your friends list?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove', style: 'destructive',
                    onPress: async () => {
                        if (!user?.uid) return;
                        setActionLoading(friendUid);
                        try {
                            await removeFriend(user.uid, friendUid);
                            setFriends(prev => prev.filter(f => f.uid !== friendUid));
                        } catch (e: any) {
                            Alert.alert('Error', e.message);
                        }
                        setActionLoading(null);
                    },
                },
            ],
        );
    };

    const friendUids = new Set(friends.map(f => f.uid));

    return (
        <ScreenBackground>
            <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                            <Text style={styles.backArrow}>‹</Text>
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Friends</Text>
                        <View style={styles.backBtn}>
                            <Text style={styles.countBadge}>{friends.length}</Text>
                        </View>
                    </View>

                    {/* Tabs */}
                    <View style={styles.tabRow}>
                        {(['friends', 'requests', 'search'] as Tab[]).map(t => (
                            <TouchableOpacity
                                key={t}
                                style={[styles.tab, tab === t && styles.tabActive]}
                                onPress={() => setTab(t)}
                            >
                                <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                                    {t === 'friends' ? `Friends (${friends.length})` :
                                     t === 'requests' ? `Requests${requests.length ? ` (${requests.length})` : ''}` :
                                     'Add Friend'}
                                </Text>
                                {t === 'requests' && requests.length > 0 && (
                                    <View style={styles.requestDot} />
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Friends List */}
                    {tab === 'friends' && (
                        <View style={styles.section}>
                            {loading && friends.length === 0 && (
                                <ActivityIndicator color="#3B82F6" style={{ marginTop: 30 }} />
                            )}
                            {!loading && friends.length === 0 && (
                                <View style={styles.emptyState}>
                                    <Text style={styles.emptyIcon}>👥</Text>
                                    <Text style={styles.emptyTitle}>No friends yet</Text>
                                    <Text style={styles.emptyDesc}>Search for players and send them a friend request!</Text>
                                    <TouchableOpacity style={styles.emptyBtn} onPress={() => setTab('search')}>
                                        <Text style={styles.emptyBtnText}>Find Friends</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            {friends.map(f => (
                                <View key={f.uid} style={styles.card}>
                                    <View style={styles.avatarCircle}>
                                        <Text style={styles.avatarLetter}>{f.displayName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                    </View>
                                    <View style={styles.cardBody}>
                                        <Text style={styles.cardName}>{f.displayName}</Text>
                                    </View>
                                    <TouchableOpacity
                                        style={styles.removeBtn}
                                        onPress={() => handleRemove(f.uid, f.displayName)}
                                        disabled={actionLoading === f.uid}
                                    >
                                        {actionLoading === f.uid ? (
                                            <ActivityIndicator size="small" color="#ef4444" />
                                        ) : (
                                            <Text style={styles.removeBtnText}>✕</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    )}

                    {/* Requests */}
                    {tab === 'requests' && (
                        <View style={styles.section}>
                            {requests.length === 0 && (
                                <View style={styles.emptyState}>
                                    <Text style={styles.emptyIcon}>📬</Text>
                                    <Text style={styles.emptyTitle}>No pending requests</Text>
                                    <Text style={styles.emptyDesc}>When someone sends you a friend request, it will appear here.</Text>
                                </View>
                            )}
                            {requests.map(r => (
                                <View key={r.from} style={styles.card}>
                                    <View style={[styles.avatarCircle, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
                                        <Text style={styles.avatarLetter}>{r.fromName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                    </View>
                                    <View style={styles.cardBody}>
                                        <Text style={styles.cardName}>{r.fromName}</Text>
                                        <Text style={styles.cardSub}>Wants to be your friend</Text>
                                    </View>
                                    {actionLoading === r.from ? (
                                        <ActivityIndicator size="small" color="#3B82F6" />
                                    ) : (
                                        <View style={styles.requestActions}>
                                            <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(r.from)}>
                                                <Text style={styles.acceptBtnText}>Accept</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={styles.declineBtn} onPress={() => handleDecline(r.from)}>
                                                <Text style={styles.declineBtnText}>✕</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            ))}
                        </View>
                    )}

                    {/* Search */}
                    {tab === 'search' && (
                        <View style={styles.section}>
                            <View style={styles.searchRow}>
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="Type a name to search..."
                                    placeholderTextColor="rgba(255,255,255,0.3)"
                                    value={searchTerm}
                                    onChangeText={setSearchTerm}
                                    onSubmitEditing={handleSearch}
                                    returnKeyType="search"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                                {searchLoading && (
                                    <View style={styles.searchSpinner}>
                                        <ActivityIndicator size="small" color="#3B82F6" />
                                    </View>
                                )}
                            </View>

                            {searchResults.length === 0 && searchTerm.trim() && !searchLoading && (
                                <View style={styles.emptyState}>
                                    <Text style={styles.emptyIcon}>🔍</Text>
                                    <Text style={styles.emptyTitle}>No users found</Text>
                                    <Text style={styles.emptyDesc}>Try a different name or spelling</Text>
                                </View>
                            )}
                            {!searchTerm.trim() && (
                                <View style={styles.emptyState}>
                                    <Text style={styles.emptyIcon}>✨</Text>
                                    <Text style={styles.emptyTitle}>Search for players</Text>
                                    <Text style={styles.emptyDesc}>Start typing a name and suggestions will appear automatically</Text>
                                </View>
                            )}

                            {searchResults.map(u => {
                                const alreadyFriend = friendUids.has(u.uid);
                                return (
                                    <View key={u.uid} style={styles.card}>
                                        <View style={[styles.avatarCircle, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
                                            <Text style={styles.avatarLetter}>{u.displayName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                        </View>
                                        <View style={styles.cardBody}>
                                            <Text style={styles.cardName}>{u.displayName}</Text>
                                            {alreadyFriend && <Text style={styles.cardSub}>Already friends</Text>}
                                        </View>
                                        {alreadyFriend ? (
                                            <View style={styles.friendedBadge}>
                                                <Text style={styles.friendedText}>✓ Friend</Text>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                style={styles.addBtn}
                                                onPress={() => handleSendRequest(u.uid, u.displayName)}
                                                disabled={actionLoading === u.uid}
                                            >
                                                {actionLoading === u.uid ? (
                                                    <ActivityIndicator size="small" color="#fff" />
                                                ) : (
                                                    <Text style={styles.addBtnText}>+ Add</Text>
                                                )}
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })}
                        </View>
                    )}

                    <View style={{ height: 40 }} />
                </View>
            </ScrollView>
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    scroll: { flex: 1, zIndex: 10 },
    container: {
        padding: 20,
        paddingTop: Platform.OS === 'web' ? 16 : 54,
        maxWidth: 500,
        alignSelf: 'center',
        width: '100%',
    },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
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
    countBadge: { color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: '800' },

    // Tabs
    tabRow: { flexDirection: 'row', gap: 6, marginBottom: 20 },
    tab: {
        flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
        position: 'relative',
    },
    tabActive: {
        backgroundColor: 'rgba(59,130,246,0.12)',
        borderColor: 'rgba(59,130,246,0.3)',
    },
    tabText: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '700' },
    tabTextActive: { color: '#3B82F6' },
    requestDot: {
        position: 'absolute', top: 6, right: 10,
        width: 8, height: 8, borderRadius: 4,
        backgroundColor: '#ef4444',
    },

    section: { gap: 10 },

    // Card
    card: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16, padding: 14,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    avatarCircle: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,193,7,0.15)',
        alignItems: 'center', justifyContent: 'center',
    },
    avatarLetter: { color: '#fff', fontSize: 18, fontWeight: '800' },
    cardBody: { flex: 1 },
    cardName: { color: '#fff', fontSize: 15, fontWeight: '700' },
    cardSub: { color: 'rgba(255,255,255,0.4)', fontSize: 11, fontWeight: '500', marginTop: 2 },

    // Actions
    removeBtn: {
        width: 34, height: 34, borderRadius: 10,
        backgroundColor: 'rgba(239,68,68,0.1)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
    },
    removeBtnText: { color: '#ef4444', fontSize: 14, fontWeight: '700' },

    requestActions: { flexDirection: 'row', gap: 8 },
    acceptBtn: {
        backgroundColor: 'rgba(16,185,129,0.15)',
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
        borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)',
    },
    acceptBtnText: { color: '#10B981', fontSize: 13, fontWeight: '700' },
    declineBtn: {
        width: 34, height: 34, borderRadius: 10,
        backgroundColor: 'rgba(239,68,68,0.1)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
    },
    declineBtnText: { color: '#ef4444', fontSize: 14, fontWeight: '700' },

    addBtn: {
        backgroundColor: 'rgba(59,130,246,0.15)',
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
        borderWidth: 1, borderColor: 'rgba(59,130,246,0.3)',
    },
    addBtnText: { color: '#3B82F6', fontSize: 13, fontWeight: '700' },

    friendedBadge: {
        backgroundColor: 'rgba(16,185,129,0.1)',
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    },
    friendedText: { color: '#10B981', fontSize: 12, fontWeight: '700' },

    // Search
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    searchInput: {
        flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16,
        fontSize: 14, color: '#fff',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    searchSpinner: {
        position: 'absolute', right: 14, top: 12,
    },

    // Empty
    emptyState: { alignItems: 'center', paddingVertical: 40 },
    emptyIcon: { fontSize: 48, marginBottom: 12 },
    emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 6 },
    emptyDesc: { color: 'rgba(255,255,255,0.4)', fontSize: 13, textAlign: 'center', maxWidth: 240 },
    emptyBtn: {
        marginTop: 16,
        backgroundColor: 'rgba(59,130,246,0.15)',
        paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12,
        borderWidth: 1, borderColor: 'rgba(59,130,246,0.3)',
    },
    emptyBtnText: { color: '#3B82F6', fontSize: 14, fontWeight: '700' },
});
