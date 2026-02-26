/**
 * Global in-app notification system.
 * Listens for friend request acceptances and room invites,
 * then shows toast banners from the top of the screen.
 */
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, TouchableOpacity, Animated, StyleSheet, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import {
    subscribeToAcceptedRequests,
    subscribeToRoomInvites,
    dismissRoomInvite,
    RoomInvite,
} from '../../modules/game/friendService';
import { joinRoom } from '../../modules/game/gameService';
import { ROUTES } from '../../navigation/routes';

// ─── Types ───────────────────────────────────────────────────────────

interface AppNotification {
    id: string;
    type: 'friend_accepted' | 'room_invite';
    title: string;
    body: string;
    icon: string;
    /** For room invites — the invite payload so we can accept */
    roomInvite?: RoomInvite;
}

interface NotificationContextValue {
    notifications: AppNotification[];
}

const NotificationContext = createContext<NotificationContextValue>({ notifications: [] });
export const useNotifications = () => useContext(NotificationContext);

// ─── Toast component ─────────────────────────────────────────────────

function Toast({ notif, onDismiss, onAction }: {
    notif: AppNotification;
    onDismiss: () => void;
    onAction?: () => void;
}) {
    const slideAnim = useRef(new Animated.Value(-120)).current;

    useEffect(() => {
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }).start();
        const timer = setTimeout(() => {
            Animated.timing(slideAnim, { toValue: -120, duration: 250, useNativeDriver: true }).start(() => onDismiss());
        }, 8000);
        return () => clearTimeout(timer);
    }, []);

    const dismiss = () => {
        Animated.timing(slideAnim, { toValue: -120, duration: 200, useNativeDriver: true }).start(() => onDismiss());
    };

    const borderColor = notif.type === 'room_invite' ? 'rgba(59,130,246,0.4)' : 'rgba(16,185,129,0.4)';
    const accentColor = notif.type === 'room_invite' ? '#3B82F6' : '#10B981';

    return (
        <Animated.View style={[styles.toast, { transform: [{ translateY: slideAnim }], borderColor }]}>
            <Text style={styles.toastIcon}>{notif.icon}</Text>
            <View style={styles.toastBody}>
                <Text style={styles.toastTitle}>{notif.title}</Text>
                <Text style={styles.toastText}>{notif.body}</Text>
            </View>
            {notif.type === 'room_invite' && onAction && (
                <TouchableOpacity style={[styles.toastActionBtn, { backgroundColor: accentColor }]} onPress={onAction}>
                    <Text style={styles.toastActionText}>Join</Text>
                </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.toastCloseBtn} onPress={dismiss}>
                <Text style={styles.toastCloseText}>✕</Text>
            </TouchableOpacity>
        </Animated.View>
    );
}

// ─── Provider ────────────────────────────────────────────────────────

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const user = useAuthStore(s => s.user);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [toastQueue, setToastQueue] = useState<AppNotification[]>([]);
    const seenIdsRef = useRef<Set<string>>(new Set());

    const pushNotification = useCallback((notif: AppNotification) => {
        if (seenIdsRef.current.has(notif.id)) return;
        seenIdsRef.current.add(notif.id);
        setNotifications(prev => [notif, ...prev].slice(0, 50));
        setToastQueue(prev => [...prev, notif]);
    }, []);

    const dismissToast = useCallback((id: string) => {
        setToastQueue(prev => prev.filter(n => n.id !== id));
    }, []);

    // Subscribe to friend request acceptances
    useEffect(() => {
        if (!user?.uid) {
            console.log("⚠️ [NOTIF] No user UID, skipping friend request subscription");
            return;
        }
        console.log("🔔 [NOTIF] Subscribing to friend requests for:", user.uid);
        const unsub = subscribeToAcceptedRequests(user.uid, (req) => {
            pushNotification({
                id: `fr_${req.to}_${req.timestamp}`,
                type: 'friend_accepted',
                title: 'Friend Request Accepted!',
                body: `${req.toName} accepted your friend request`,
                icon: '🤝',
            });
        });
        return () => {
            console.log("🔕 [NOTIF] Unsubscribing from friend requests");
            unsub();
        };
    }, [user?.uid, pushNotification]);

    // Subscribe to room invites
    useEffect(() => {
        if (!user?.uid) {
            console.log("⚠️ [NOTIF] No user UID, skipping room invite subscription");
            return;
        }
        console.log("🔔 [NOTIF] Subscribing to room invites for:", user.uid);
        const unsub = subscribeToRoomInvites(user.uid, (invites) => {
            for (const invite of invites) {
                pushNotification({
                    id: `ri_${invite.id}`,
                    type: 'room_invite',
                    title: 'Room Invite!',
                    body: `${invite.fromName} invited you to room ${invite.roomCode}`,
                    icon: '🏠',
                    roomInvite: invite,
                });
            }
        });
        return () => {
            console.log("🔕 [NOTIF] Unsubscribing from room invites");
            unsub();
        };
    }, [user?.uid, pushNotification]);

    const handleJoinRoom = useCallback(async (notif: AppNotification) => {
        if (!notif.roomInvite || !user?.uid) return;
        try {
            await joinRoom(notif.roomInvite.roomCode, user.uid, user.displayName || 'Player');
            await dismissRoomInvite(notif.roomInvite.id);
            dismissToast(notif.id);
            router.push(`${ROUTES.ROOM}?code=${encodeURIComponent(notif.roomInvite.roomCode)}`);
        } catch (e: any) {
            console.error('Join room from notification failed:', e);
        }
    }, [user, dismissToast]);

    const handleDeclineInvite = useCallback(async (notif: AppNotification) => {
        if (!notif.roomInvite) return;
        await dismissRoomInvite(notif.roomInvite.id).catch(() => {});
        dismissToast(notif.id);
    }, [dismissToast]);

    // Only show the top toast
    const activeToast = toastQueue[0] || null;

    return (
        <NotificationContext.Provider value={{ notifications }}>
            {children}
            {activeToast && (
                <View style={styles.toastContainer} pointerEvents="box-none">
                    <Toast
                        key={activeToast.id}
                        notif={activeToast}
                        onDismiss={() => {
                            if (activeToast.roomInvite) {
                                handleDeclineInvite(activeToast);
                            } else {
                                dismissToast(activeToast.id);
                            }
                        }}
                        onAction={activeToast.type === 'room_invite'
                            ? () => handleJoinRoom(activeToast)
                            : undefined
                        }
                    />
                </View>
            )}
        </NotificationContext.Provider>
    );
}

// ─── Styles ──────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    toastContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        alignItems: 'center',
        paddingTop: Platform.OS === 'web' ? 12 : 52,
        paddingHorizontal: 16,
    },
    toast: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1a1d2e',
        borderRadius: 16,
        padding: 14,
        gap: 12,
        width: '100%',
        maxWidth: 420,
        borderWidth: 1.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 20,
    },
    toastIcon: { fontSize: 28 },
    toastBody: { flex: 1 },
    toastTitle: { color: '#fff', fontSize: 14, fontWeight: '800' },
    toastText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '500', marginTop: 2 },
    toastActionBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 10,
    },
    toastActionText: { color: '#fff', fontSize: 13, fontWeight: '800' },
    toastCloseBtn: {
        width: 28, height: 28, borderRadius: 8,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', justifyContent: 'center',
    },
    toastCloseText: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '700' },
});
