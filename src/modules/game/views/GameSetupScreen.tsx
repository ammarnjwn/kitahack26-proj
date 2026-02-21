/**
 * Game Setup Screen — Create or Join a game room
 */
import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import { createRoom, joinRoom, subscribeToRoom } from '../gameService';
import { GameRoom } from '../types';
import { COLORS, RADII, SHADOWS } from '../../../shared/theme';
import { ScreenBackground } from '../../../shared/ScreenBackground';

export default function GameSetupScreen() {
    const { user } = useAuth();
    const [mode, setMode] = useState<'menu' | 'create' | 'join' | 'lobby'>('menu');
    const [roomCode, setRoomCode] = useState('');
    const [inputCode, setInputCode] = useState('');
    const [room, setRoom] = useState<GameRoom | null>(null);
    const [loading, setLoading] = useState(false);

    // Subscribe to room updates when in lobby
    useEffect(() => {
        if (!roomCode) return;
        const unsub = subscribeToRoom(roomCode, (r) => {
            setRoom(r);
            // If game started, navigate to board
            if (r.status === 'playing') {
                router.replace({ pathname: '/game-board', params: { code: roomCode } });
            }
        });
        return () => unsub();
    }, [roomCode]);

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
            // Import startGame dynamically to avoid circular deps
            const { startGame } = require('../gameService');
            await startGame(roomCode);
        } catch (e: any) {
            Alert.alert('Error', e.message);
        }
        setLoading(false);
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
                    <View style={styles.menuContent}>
                        <Text style={styles.bigEmoji}>👥</Text>
                        <Text style={styles.title}>Game Lobby</Text>

                        {/* Room Code */}
                        <View style={styles.codeCard}>
                            <Text style={styles.codeLabel}>ROOM CODE</Text>
                            <Text style={styles.codeDisplay}>{roomCode}</Text>
                            <Text style={styles.codeHint}>Share this code with friends</Text>
                        </View>

                        {/* Players */}
                        <View style={styles.playersSection}>
                            <Text style={styles.playersTitle}>
                                Players ({room.players.length}/4)
                            </Text>
                            {room.players.map((p, i) => (
                                <View key={p.uid} style={styles.playerRow}>
                                    <View style={[styles.playerDot, { backgroundColor: p.color }]} />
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
                                        {room.players.length < 2 ? 'Need 2+ players' : '🚀 Start Game'}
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
                    </View>
                )}

                {(mode === 'create' && !room) && (
                    <View style={styles.loadingCenter}>
                        <ActivityIndicator color={COLORS.primary} size="large" />
                        <Text style={styles.loadingText}>Creating room...</Text>
                    </View>
                )}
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
    loadingCenter: {
        flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16,
    },
    loadingText: {
        color: COLORS.textSecondary, fontSize: 15,
    },
});
