/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial dashboard and navigation setup
 * v4.3.0      2026-02-21    Gemini    Premium polished dashboard — vibrant cards, big points
 * ***********************************************************************************
 */

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Alert,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase/config";
import { ROUTES } from "../../src/navigation";
import { useAuth } from "../../src/modules/auth";
import { COLORS, SHADOWS, RADII } from "../../src/shared/theme";
import { ScreenBackground } from "../../src/shared/ScreenBackground";
import type { UserData } from "../../src/shared/types";
import { loadOrCreateGame } from "../../src/modules/game/gameService";
import { LEVEL_TITLES, getLevelProgress, getXPForNextLevel, GameState } from "../../src/modules/game/types";

export default function HomeScreen() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      if (user?.uid) {
        setLoading(true);
        try {
          const userDoc = await getDoc(doc(db, "users", `user_${user.uid}`));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          }
          // Also load game state for XP/level
          const game = await loadOrCreateGame(user.uid);
          setGameState(game);
        } catch (error: unknown) {
          console.error("Error fetching user data:", error);
          Alert.alert("Connection Error", "Couldn't load your data. Try again later.");
        } finally {
          setLoading(false);
        }
      }
    };
    fetchUserData();
  }, [user]);

  const cardWidth = (width - 48 - 14) / 2;

  return (
    <ScreenBackground>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Hello,</Text>
              <Text style={styles.userName}>
                {user?.displayName || "Eco Hero"}
              </Text>
            </View>
            <View style={styles.avatarMini}>
              <Text style={styles.avatarTextMini}>
                {user?.displayName?.charAt(0).toUpperCase() || "?"}
              </Text>
            </View>
          </View>

          {/* Points Card — Premium glass with glow */}
          <View style={styles.pointsCardOuter}>
            <View style={styles.pointsCard}>
              <View style={styles.pointsTop}>
                <View>
                  <Text style={styles.pointsLabel}>Available Points</Text>
                  <Text style={styles.pointsValue}>
                    {loading ? "..." : (gameState?.totalScore ?? userData?.totalPoints ?? 0).toLocaleString()}
                  </Text>
                </View>
                <TouchableOpacity style={styles.pointsDiamond} onPress={() => router.push(ROUTES.SHOP)}>
                  <Text style={styles.diamondEmoji}>💎</Text>
                  <Text style={{ color: '#C4B5FD', fontSize: 13, fontWeight: '800', marginTop: 2 }}>
                    {gameState?.diamonds || 0}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={styles.pointsBottom}>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelDot}>●</Text>
                  <Text style={styles.levelText}>
                    Level {gameState?.level || 1} · {LEVEL_TITLES[gameState?.level || 1] || "Eco Novice"}
                  </Text>
                </View>
                <Text style={styles.pointsXp}>
                  {gameState?.xp || 0} / {getXPForNextLevel(gameState?.level || 1)} XP
                </Text>
              </View>
              {/* XP progress bar */}
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, {
                  width: `${getLevelProgress(gameState?.xp || 0, gameState?.level || 1) * 100}%` as `${number}%`
                }]} />
              </View>
            </View>
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            <TouchableOpacity
              style={[styles.actionCard, { width: cardWidth }]}
              onPress={() => router.push(ROUTES.GAME_SETUP)}
            >
              <View style={[styles.actionIconBg, { backgroundColor: 'rgba(59,130,246,0.2)' }]}>
                <Text style={styles.actionEmoji}>🚀</Text>
              </View>
              <Text style={styles.actionLabel}>Missions</Text>
              <Text style={styles.actionSub}>Play now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { width: cardWidth }]}
              onPress={() => router.push(ROUTES.SHOP)}
            >
              <View style={[styles.actionIconBg, { backgroundColor: 'rgba(139,92,246,0.2)' }]}>
                <Text style={styles.actionEmoji}>💎</Text>
              </View>
              <Text style={styles.actionLabel}>Shop</Text>
              <Text style={styles.actionSub}>Hints & Power‑ups</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { width: cardWidth }]}
              onPress={() => router.push('/(tabs)/leaderboard')}
            >
              <View style={[styles.actionIconBg, { backgroundColor: 'rgba(251,191,36,0.2)' }]}>
                <Text style={styles.actionEmoji}>🏆</Text>
              </View>
              <Text style={styles.actionLabel}>Rankings</Text>
              <Text style={styles.actionSub}>Leaderboard</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { width: cardWidth }]}
              onPress={() => Alert.alert("Coming Soon", "Social features coming soon!")}
            >
              <View style={[styles.actionIconBg, { backgroundColor: 'rgba(167,139,250,0.2)' }]}>
                <Text style={styles.actionEmoji}>👥</Text>
              </View>
              <Text style={styles.actionLabel}>Social</Text>
              <Text style={styles.actionSub}>3 friends</Text>
            </TouchableOpacity>
          </View>

          {/* Play Territory CTA */}
          <TouchableOpacity
            style={styles.aiButton}
            onPress={() => router.push(ROUTES.GAME_SETUP)}
          >
            <View style={styles.aiButtonContent}>
              <Text style={styles.aiEmoji}>🌍</Text>
              <Text style={styles.aiButtonText}>Play Territory of Care</Text>
            </View>
          </TouchableOpacity>

          {/* Achievements */}
          <Text style={styles.sectionTitle}>Recent Achievements</Text>
          <View style={styles.achievementList}>
            <View style={styles.achievementCard}>
              <View style={[styles.achIconBg, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
                <Text style={styles.achEmoji}>💧</Text>
              </View>
              <View style={styles.achievementInfo}>
                <Text style={styles.achievementTitle}>Water Saver</Text>
                <Text style={styles.achievementDate}>Unlocked yesterday</Text>
              </View>
              <View style={styles.xpBadge}>
                <Text style={styles.achievementPoints}>+50 XP</Text>
              </View>
            </View>

            <View style={styles.achievementCard}>
              <View style={[styles.achIconBg, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
                <Text style={styles.achEmoji}>♻️</Text>
              </View>
              <View style={styles.achievementInfo}>
                <Text style={styles.achievementTitle}>Recycle King</Text>
                <Text style={styles.achievementDate}>Unlocked 3 days ago</Text>
              </View>
              <View style={styles.xpBadge}>
                <Text style={styles.achievementPoints}>+100 XP</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    zIndex: 10,
  },
  content: {
    padding: 24,
    paddingTop: Platform.OS === 'web' ? 16 : 50,
    paddingBottom: 40,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
    marginTop: 10,
  },
  greeting: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  userName: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  avatarMini: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOWS.glow,
  },
  avatarTextMini: {
    fontSize: 20,
    color: "#FFF",
    fontWeight: "bold",
  },

  // Points Card
  pointsCardOuter: {
    marginBottom: 32,
    borderRadius: RADII.xl,
    ...SHADOWS.glow,
  },
  pointsCard: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: RADII.xl,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  pointsTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  pointsLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 6,
  },
  pointsValue: {
    color: COLORS.textPrimary,
    fontSize: 48,
    fontWeight: "900",
    letterSpacing: -2,
  },
  pointsDiamond: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(59,130,246,0.15)',
    alignItems: "center",
    justifyContent: "center",
  },
  diamondEmoji: {
    fontSize: 26,
  },
  pointsBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "rgba(16,185,129,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.full,
    gap: 6,
  },
  levelDot: {
    color: COLORS.accent,
    fontSize: 8,
  },
  levelText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: "bold",
  },
  pointsXp: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },

  // Section Title
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.textPrimary,
    marginBottom: 16,
    letterSpacing: -0.3,
  },

  // Action Grid
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  actionCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: 18,
    borderRadius: RADII.xl,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  actionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  actionEmoji: {
    fontSize: 24,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  actionSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },

  // AI Button
  aiButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.xl,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 32,
    ...SHADOWS.button,
    shadowColor: COLORS.secondary,
  },
  aiButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  aiEmoji: {
    fontSize: 20,
  },
  aiButtonText: {
    color: COLORS.textDark,
    fontSize: 16,
    fontWeight: "800",
  },

  // Achievements
  achievementList: {
    gap: 10,
  },
  achievementCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADII.lg,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  achIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achEmoji: {
    fontSize: 22,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  achievementDate: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  xpBadge: {
    backgroundColor: "rgba(16,185,129,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  achievementPoints: {
    fontSize: 13,
    fontWeight: "bold",
    color: COLORS.accent,
  },
});
