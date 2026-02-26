/**
 * Game Setup Screen — Create or Join a game room
 */
import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, ScrollView, Modal,
    StyleSheet, ActivityIndicator, Alert, Platform, Image,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import { createRoom, joinRoom, subscribeToRoom, startGame, updatePlayerAvatar } from '../gameService';
import { GameRoom, ROOM_TIMER_OPTIONS, ROOM_TIMER_10_SEC } from '../types';
import { useRoom } from '../context/RoomContext';
import { generateAvatarImage } from '../../../shared/services/ai';
import { getFriendsList, sendRoomInvite, FriendProfile } from '../friendService';
import { COLORS, RADII, SHADOWS } from '../../../shared/theme';
import { ScreenBackground } from '../../../shared/ScreenBackground';

export default function GameSetupScreen() {
    const { user } = useAuth();
    const { setRoomCode: setGlobalRoomCode, setRoom: setGlobalRoom } = useRoom();
    const params = useLocalSearchParams<{ code?: string }>();
    const [mode, setMode] = useState<'menu' | 'create' | 'join' | 'lobby'>('menu');
    const [roomCode, setRoomCode] = useState('');
    const [inputCode, setInputCode] = useState('');
    const [room, setRoom] = useState<GameRoom | null>(null);
    const [loading, setLoading] = useState(false);
    const [timerMinutes, setTimerMinutes] = useState<number>(10);
    const [avatarPrompt, setAvatarPrompt] = useState('');
    const [generatingAvatar, setGeneratingAvatar] = useState(false);
    const myAvatar = room?.players.find(p => p.uid === user?.uid)?.avatarUrl;

    // Friends invite modal
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [friendsList, setFriendsList] = useState<FriendProfile[]>([]);
    const [invitedUids, setInvitedUids] = useState<Set<string>>(new Set());
    const [loadingFriends, setLoadingFriends] = useState(false);
    const [invitingUid, setInvitingUid] = useState<string | null>(null);

    const loadFriends = async () => {
        if (!user?.uid) return;
        setLoadingFriends(true);
        try { setFriendsList(await getFriendsList(user.uid)); } catch {}
        setLoadingFriends(false);
    };

    const handleInvite = async (friendUid: string) => {
        if (!user?.uid || !roomCode) return;
        setInvitingUid(friendUid);
        try {
            await sendRoomInvite(roomCode, user.uid, user.displayName || 'Player', friendUid);
            setInvitedUids(prev => new Set(prev).add(friendUid));
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setInvitingUid(null);
    };

    const openInviteModal = () => {
        loadFriends();
        setShowInviteModal(true);
    };

    // When arriving via invite (params.code), go straight to lobby
    useEffect(() => {
        const code = typeof params.code === 'string' ? params.code.trim().toUpperCase() : '';
        if (code && code.length >= 6) {
            setRoomCode(code);
            setMode('lobby');
        }
    }, [params.code]);

    // Subscribe to room updates when in lobby
    useEffect(() => {
        if (!roomCode) return;
        const unsub = subscribeToRoom(roomCode, (r) => {
            setRoom(r);
            if (r.status === 'playing') {
                setGlobalRoomCode(roomCode);
                setGlobalRoom(r);
                router.replace('/game-setup');
            }
        });
        return () => unsub();
    }, [roomCode, setGlobalRoomCode, setGlobalRoom]);

    const handleCreate = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const code = await createRoom(user.uid, user.displayName || 'Player');
            setRoomCode(code);
            setMode('lobby');
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setLoading(false);
    };

    const handleJoin = async () => {
        if (!user || !inputCode.trim()) return;
        setLoading(true);
        try {
            await joinRoom(inputCode.toUpperCase(), user.uid, user.displayName || 'Player');
            setRoomCode(inputCode.toUpperCase());
            setMode('lobby');
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setLoading(false);
    };

    const handleStart = async () => {
        if (!room || room.players.length < 2) {
            Alert.alert('Need Players', 'At least 2 players needed to start!');
            return;
        }
        setLoading(true);
        try {
            await startGame(roomCode, timerMinutes);
            setGlobalRoomCode(roomCode);
            setGlobalRoom({ ...room, timerMinutes, startedAt: Date.now() });
            router.replace('/game-setup');
        } catch (e: any) {
            console.error('❌ [GAME] startGame error:', JSON.stringify({ code: e?.code, message: e?.message }));
            console.error('❌ [GAME] startGame full error:', e);
            Alert.alert('Error', e.message);
        }
        setLoading(false);
    };

    const handleGenerateAvatar = async () => {
        if (!avatarPrompt.trim() || !roomCode || !user) return;
        setGeneratingAvatar(true);
        try {
            const dataUri = await generateAvatarImage(avatarPrompt.trim());
            await updatePlayerAvatar(roomCode, user.uid, dataUri);
        } catch (e: any) {
            Alert.alert('Avatar Error', e.message || 'Failed to generate avatar');
        }
        setGeneratingAvatar(false);
    };

    const isHost = user?.uid === room?.hostId;

    return (
        <ScreenBackground>
            <View style={styles.container}>
                {/* Back */}
                <TouchableOpacity style={styles.backBtn} onPress={() => {
                    if (mode === 'menu') router.back();
                    else setMode('menu');
                }}>
                    <View style={styles.backCircle}>
                        <Text style={styles.backArrow}>‹</Text>
                    </View>
                </TouchableOpacity>

                {mode === 'menu' && (
                    <View style={styles.menuContent}>
                        <Text style={styles.bigEmoji}>🌍</Text>
                        <Text style={styles.title}>Territory of Care</Text>
                        <Text style={styles.subtitle}>Compete to claim territories by completing eco-missions</Text>

                        <TouchableOpacity style={styles.primaryBtn} onPress={() => { setMode('create'); handleCreate(); }}>
                            <Text style={styles.primaryBtnEmoji}>🏠</Text>
                            <View>
                                <Text style={styles.primaryBtnText}>Create Room</Text>
                                <Text style={styles.primaryBtnSub}>Host a new game</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.secondaryBtn} onPress={() => setMode('join')}>
                            <Text style={styles.primaryBtnEmoji}>🔗</Text>
                            <View>
                                <Text style={styles.secondaryBtnText}>Join Room</Text>
                                <Text style={styles.secondaryBtnSub}>Enter a code to join</Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                )}

                {mode === 'join' && (
                    <View style={styles.menuContent}>
                        <Text style={styles.bigEmoji}>🔗</Text>
                        <Text style={styles.title}>Join Game</Text>
                        <Text style={styles.subtitle}>Enter the room code from your host</Text>

                        <TextInput
                            style={styles.codeInput}
                            placeholder="ENTER CODE"
                            placeholderTextColor="rgba(255,255,255,0.3)"
                            value={inputCode}
                            onChangeText={(t) => setInputCode(t.toUpperCase())}
                            maxLength={6}
                            autoCapitalize="characters"
                        />

                        <TouchableOpacity
                            style={[styles.primaryBtn, styles.joinBtn]}
                            onPress={handleJoin}
                            disabled={inputCode.length < 6 || loading}
                        >
                            {loading ? (
                                <ActivityIndicator color={COLORS.textDark} />
                            ) : (
                                <Text style={styles.primaryBtnText}>Join Game →</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                )}

                {(mode === 'lobby' || mode === 'create') && room && (
                    <ScrollView
                        style={styles.lobbyScroll}
                        contentContainerStyle={styles.lobbyScrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <Text style={styles.bigEmoji}>👥</Text>
                        <Text style={styles.title}>Game Lobby</Text>

                        {/* Room Code */}
                        <View style={styles.codeCard}>
                            <Text style={styles.codeLabel}>ROOM CODE</Text>
                            <Text style={styles.codeDisplay}>{roomCode}</Text>
                            <Text style={styles.codeHint}>Share this code with friends</Text>
                        </View>

                        {/* Invite Friends */}
                        {room.players.length < 4 && (
                            <TouchableOpacity style={styles.inviteBtn} onPress={openInviteModal}>
                                <Text style={styles.inviteBtnEmoji}>🤝</Text>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.inviteBtnText}>Invite Friends</Text>
                                    <Text style={styles.inviteBtnSub}>Send room code to your friends</Text>
                                </View>
                                <Text style={styles.inviteBtnArrow}>→</Text>
                            </TouchableOpacity>
                        )}

                        {/* Your Avatar */}
                        <View style={styles.avatarSection}>
                            <Text style={styles.timerLabel}>🎨 Your Avatar</Text>
                            {myAvatar ? (
                                <View style={styles.avatarPreviewWrap}>
                                    <Image source={{ uri: myAvatar }} style={styles.avatarPreview} />
                                    <TouchableOpacity style={styles.avatarRegenBtn} onPress={() => { setAvatarPrompt(''); }}>
                                        <Text style={styles.avatarRegenText}>Change</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <View style={styles.avatarInputRow}>
                                    <TextInput
                                        style={styles.avatarInput}
                                        placeholder="Describe your avatar..."
                                        placeholderTextColor="rgba(255,255,255,0.3)"
                                        value={avatarPrompt}
                                        onChangeText={setAvatarPrompt}
                                        editable={!generatingAvatar}
                                    />
                                    <TouchableOpacity
                                        style={[styles.avatarGenBtn, (!avatarPrompt.trim() || generatingAvatar) && { opacity: 0.4 }]}
                                        onPress={handleGenerateAvatar}
                                        disabled={!avatarPrompt.trim() || generatingAvatar}
                                    >
                                        {generatingAvatar ? (
                                            <ActivityIndicator size="small" color="#FFF" />
                                        ) : (
                                            <Text style={styles.avatarGenBtnText}>Generate</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            )}
                            <Text style={styles.codeHint}>AI will create an avatar from your description</Text>
                        </View>

                        {/* Players */}
                        <View style={styles.playersSection}>
                            <Text style={styles.playersTitle}>
                                Players ({room.players.length}/4)
                            </Text>
                            {room.players.map((p) => (
                                <View key={p.uid} style={styles.playerRow}>
                                    {p.avatarUrl ? (
                                        <Image source={{ uri: p.avatarUrl }} style={styles.playerAvatar} />
                                    ) : (
                                        <View style={[styles.playerDot, { backgroundColor: p.color }]} />
                                    )}
                                    <Text style={styles.playerName}>{p.displayName}</Text>
                                    {p.uid === room.hostId && (
                                        <View style={styles.hostBadge}>
                                            <Text style={styles.hostBadgeText}>HOST</Text>
                                        </View>
                                    )}
                                </View>
                            ))}

                            {/* Empty slots */}
                            {Array.from({ length: 4 - room.players.length }).map((_, i) => (
                                <View key={`empty_${i}`} style={styles.playerRow}>
                                    <View style={[styles.playerDot, { backgroundColor: 'rgba(255,255,255,0.1)' }]} />
                                    <Text style={styles.playerEmpty}>Waiting for player...</Text>
                                </View>
                            ))}
                        </View>

                        {/* Timer picker (host only) */}
                        {isHost && (
                            <View style={styles.timerSection}>
                                <Text style={styles.timerLabel}>⏱ Game Duration</Text>
                                <View style={styles.timerRow}>
                                    {ROOM_TIMER_OPTIONS.map((mins) => {
                                        const is10Sec = mins === ROOM_TIMER_10_SEC;
                                        const label = is10Sec ? '10 sec' : `${mins}m`;
                                        return (
                                            <TouchableOpacity
                                                key={is10Sec ? '10sec' : mins}
                                                style={[
                                                    styles.timerChip,
                                                    timerMinutes === mins && styles.timerChipActive,
                                                ]}
                                                onPress={() => setTimerMinutes(mins)}
                                            >
                                                <Text style={[
                                                    styles.timerChipText,
                                                    timerMinutes === mins && styles.timerChipTextActive,
                                                ]}>
                                                    {label}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>
                        )}

                        {/* Start button (host only) */}
                        {isHost && (
                            <TouchableOpacity
                                style={[styles.startBtn, room.players.length < 2 && styles.startBtnDisabled]}
                                onPress={handleStart}
                                disabled={loading || room.players.length < 2}
                            >
                                {loading ? (
                                    <View style={styles.loadingRow}>
                                        <ActivityIndicator color={COLORS.textDark} />
                                        <Text style={styles.startBtnText}>  Generating missions...</Text>
                                    </View>
                                ) : (
                                    <Text style={styles.startBtnText}>
                                        {room.players.length < 2 ? 'Need 2+ players' : `🚀 Start Game (${timerMinutes === ROOM_TIMER_10_SEC ? '10 sec' : `${timerMinutes}m`})`}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        )}

                        {!isHost && (
                            <View style={styles.waitingCard}>
                                <ActivityIndicator color={COLORS.primary} size="small" />
                                <Text style={styles.waitingText}>Waiting for host to start...</Text>
                            </View>
                        )}
                    </ScrollView>
                )}

                {(mode === 'create' && !room) && (
                    <View style={styles.loadingCenter}>
                        <ActivityIndicator color={COLORS.primary} size="large" />
                        <Text style={styles.loadingText}>Creating room...</Text>
                    </View>
                )}

                {/* Invite Friends Modal */}
                <Modal visible={showInviteModal} transparent animationType="slide" onRequestClose={() => setShowInviteModal(false)}>
                    <View style={styles.inviteOverlay}>
                        <View style={styles.inviteCard}>
                            <View style={styles.inviteHeader}>
                                <Text style={styles.inviteTitle}>Invite Friends</Text>
                                <TouchableOpacity onPress={() => setShowInviteModal(false)}>
                                    <Text style={styles.inviteClose}>✕</Text>
                                </TouchableOpacity>
                            </View>
                            {loadingFriends ? (
                                <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 30 }} />
                            ) : friendsList.length === 0 ? (
                                <View style={styles.inviteEmpty}>
                                    <Text style={styles.inviteEmptyIcon}>👥</Text>
                                    <Text style={styles.inviteEmptyText}>No friends yet</Text>
                                    <Text style={styles.inviteEmptySub}>Add friends from the Friends screen first</Text>
                                </View>
                            ) : (
                                <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                                    {friendsList.map(f => {
                                        const alreadyInRoom = room?.players.some(p => p.uid === f.uid);
                                        const alreadyInvited = invitedUids.has(f.uid);
                                        return (
                                            <View key={f.uid} style={styles.inviteRow}>
                                                <View style={styles.inviteAvatar}>
                                                    <Text style={styles.inviteAvatarText}>{f.displayName?.charAt(0)?.toUpperCase() || '?'}</Text>
                                                </View>
                                                <Text style={styles.inviteName} numberOfLines={1}>{f.displayName}</Text>
                                                {alreadyInRoom ? (
                                                    <View style={styles.invitedBadge}>
                                                        <Text style={styles.invitedBadgeText}>In Room</Text>
                                                    </View>
                                                ) : alreadyInvited ? (
                                                    <View style={styles.invitedBadge}>
                                                        <Text style={styles.invitedBadgeText}>✓ Sent</Text>
                                                    </View>
                                                ) : (
                                                    <TouchableOpacity
                                                        style={styles.inviteSendBtn}
                                                        onPress={() => handleInvite(f.uid)}
                                                        disabled={invitingUid === f.uid}
                                                    >
                                                        {invitingUid === f.uid ? (
                                                            <ActivityIndicator size="small" color="#fff" />
                                                        ) : (
                                                            <Text style={styles.inviteSendText}>Invite</Text>
                                                        )}
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        );
                                    })}
                                </ScrollView>
                            )}
                        </View>
                    </View>
                </Modal>
            </View>
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        paddingTop: Platform.OS === 'web' ? 20 : 56,
        zIndex: 10,
    },
    backBtn: {
        marginBottom: 20,
        alignSelf: 'flex-start',
    },
    backCircle: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    },
    backArrow: {
        color: '#FFF', fontSize: 24, fontWeight: '300', marginTop: -2,
    },
    menuContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        paddingBottom: 40,
    },
    lobbyScroll: {
        flex: 1,
        width: '100%',
    },
    lobbyScrollContent: {
        alignItems: 'center',
        gap: 16,
        paddingBottom: 40,
    },
    bigEmoji: { fontSize: 64, marginBottom: 8 },
    title: {
        fontSize: 28, fontWeight: '800', color: '#FFF',
        letterSpacing: -0.5, textAlign: 'center',
    },
    subtitle: {
        fontSize: 15, color: COLORS.textSecondary,
        textAlign: 'center', marginBottom: 24, maxWidth: 280,
    },
    primaryBtn: {
        backgroundColor: COLORS.secondary,
        borderRadius: RADII.xl, paddingVertical: 18, paddingHorizontal: 24,
        width: '100%', flexDirection: 'row', alignItems: 'center', gap: 14,
        ...SHADOWS.button,
    },
    primaryBtnEmoji: { fontSize: 28 },
    primaryBtnText: {
        color: COLORS.textDark, fontSize: 18, fontWeight: '800',
    },
    primaryBtnSub: {
        color: 'rgba(0,0,0,0.5)', fontSize: 12, fontWeight: '600',
    },
    secondaryBtn: {
        backgroundColor: 'rgba(255,255,255,0.07)',
        borderRadius: RADII.xl, paddingVertical: 18, paddingHorizontal: 24,
        width: '100%', flexDirection: 'row', alignItems: 'center', gap: 14,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    secondaryBtnText: {
        color: '#FFF', fontSize: 18, fontWeight: '700',
    },
    secondaryBtnSub: {
        color: COLORS.textMuted, fontSize: 12, fontWeight: '500',
    },
    codeInput: {
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: RADII.xl, paddingVertical: 20, paddingHorizontal: 24,
        width: '100%', fontSize: 32, fontWeight: '800',
        color: '#FFF', textAlign: 'center', letterSpacing: 8,
        borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)',
    },
    joinBtn: {
        justifyContent: 'center',
    },
    codeCard: {
        backgroundColor: 'rgba(59,130,246,0.1)',
        borderRadius: RADII.xl, padding: 24,
        width: '100%', alignItems: 'center',
        borderWidth: 1, borderColor: 'rgba(59,130,246,0.2)',
    },
    codeLabel: {
        fontSize: 11, fontWeight: '700', color: COLORS.primary,
        letterSpacing: 1.5,
    },
    codeDisplay: {
        fontSize: 40, fontWeight: '900', color: '#FFF',
        letterSpacing: 6, marginVertical: 8,
    },
    codeHint: {
        fontSize: 12, color: COLORS.textMuted,
    },
    playersSection: {
        width: '100%', gap: 8,
    },
    playersTitle: {
        fontSize: 16, fontWeight: '700', color: '#FFF', marginBottom: 8,
    },
    playerRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: RADII.lg, padding: 14,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    playerDot: {
        width: 14, height: 14, borderRadius: 7,
    },
    playerName: {
        color: '#FFF', fontSize: 15, fontWeight: '600', flex: 1,
    },
    playerEmpty: {
        color: COLORS.textMuted, fontSize: 14, fontStyle: 'italic',
    },
    hostBadge: {
        backgroundColor: 'rgba(251,191,36,0.15)',
        paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADII.full,
    },
    hostBadgeText: {
        color: COLORS.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1,
    },
    startBtn: {
        backgroundColor: COLORS.accent,
        borderRadius: RADII.xl, paddingVertical: 18,
        width: '100%', alignItems: 'center', marginTop: 8,
        ...SHADOWS.button,
    },
    startBtnDisabled: {
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    startBtnText: {
        color: COLORS.textDark, fontSize: 18, fontWeight: '800',
    },
    loadingRow: {
        flexDirection: 'row', alignItems: 'center',
    },
    waitingCard: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: 'rgba(59,130,246,0.1)',
        borderRadius: RADII.lg, padding: 16, width: '100%',
        justifyContent: 'center',
    },
    waitingText: {
        color: COLORS.primary, fontSize: 14, fontWeight: '600',
    },
    avatarSection: {
        width: '100%', gap: 8,
    },
    avatarInputRow: {
        flexDirection: 'row', gap: 8,
    },
    avatarInput: {
        flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: RADII.lg, paddingVertical: 12, paddingHorizontal: 14,
        fontSize: 14, color: '#FFF',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    avatarGenBtn: {
        backgroundColor: COLORS.primary,
        borderRadius: RADII.lg, paddingHorizontal: 16, justifyContent: 'center',
    },
    avatarGenBtnText: {
        color: '#FFF', fontSize: 14, fontWeight: '700',
    },
    avatarPreviewWrap: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
    },
    avatarPreview: {
        width: 64, height: 64, borderRadius: 16,
        borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
    },
    avatarRegenBtn: {
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: RADII.lg, paddingHorizontal: 14, paddingVertical: 8,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    avatarRegenText: {
        color: COLORS.textSecondary, fontSize: 13, fontWeight: '600',
    },
    playerAvatar: {
        width: 32, height: 32, borderRadius: 16,
    },
    timerSection: {
        width: '100%', gap: 8,
    },
    timerLabel: {
        color: '#FFF', fontSize: 15, fontWeight: '700',
    },
    timerRow: {
        flexDirection: 'row', gap: 8, flexWrap: 'wrap',
    },
    timerChip: {
        paddingHorizontal: 16, paddingVertical: 10,
        borderRadius: 12, borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.15)',
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    timerChipActive: {
        borderColor: COLORS.accent,
        backgroundColor: 'rgba(16,185,129,0.15)',
    },
    timerChipText: {
        color: 'rgba(255,255,255,0.5)', fontSize: 15, fontWeight: '700',
    },
    timerChipTextActive: {
        color: COLORS.accent,
    },
    loadingCenter: {
        flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16,
    },
    loadingText: {
        color: COLORS.textSecondary, fontSize: 15,
    },

    // Invite Friends button in lobby
    inviteBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: 'rgba(16,185,129,0.1)',
        borderRadius: RADII.xl, padding: 16,
        width: '100%',
        borderWidth: 1, borderColor: 'rgba(16,185,129,0.25)',
    },
    inviteBtnEmoji: { fontSize: 28 },
    inviteBtnText: { color: '#10B981', fontSize: 16, fontWeight: '700' },
    inviteBtnSub: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '500', marginTop: 2 },
    inviteBtnArrow: { color: '#10B981', fontSize: 20, fontWeight: '700' },

    // Invite modal
    inviteOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    inviteCard: {
        backgroundColor: '#1a1d2e',
        borderTopLeftRadius: 24, borderTopRightRadius: 24,
        padding: 24, paddingBottom: 40,
        maxHeight: '70%',
    },
    inviteHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 20,
    },
    inviteTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
    inviteClose: { color: 'rgba(255,255,255,0.4)', fontSize: 20, fontWeight: '700', padding: 4 },
    inviteEmpty: { alignItems: 'center', paddingVertical: 30 },
    inviteEmptyIcon: { fontSize: 40, marginBottom: 10 },
    inviteEmptyText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    inviteEmptySub: { color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 4 },

    inviteRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingVertical: 12,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    inviteAvatar: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,193,7,0.15)',
        alignItems: 'center', justifyContent: 'center',
    },
    inviteAvatarText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    inviteName: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '600' },
    inviteSendBtn: {
        backgroundColor: '#3B82F6',
        paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10,
    },
    inviteSendText: { color: '#fff', fontSize: 13, fontWeight: '700' },
    invitedBadge: {
        backgroundColor: 'rgba(16,185,129,0.1)',
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    },
    invitedBadgeText: { color: '#10B981', fontSize: 12, fontWeight: '700' },
});
