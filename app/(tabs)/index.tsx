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
  useWindowDimensions,
  Alert,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase/config";
import { ROUTES } from "../../src/navigation";
import { useAuth } from "../../src/modules/auth";
import { ScreenBackground } from "../../src/shared/ScreenBackground";
import type { UserData } from "../../src/shared/types";
import { loadOrCreateGame } from "../../src/modules/game/gameService";
import { LEVEL_TITLES, getLevelProgress, getXPForNextLevel, GameState, ACHIEVEMENTS } from "../../src/modules/game/types";
import { getIncomingRequests } from "../../src/modules/game/friendService";

export default function HomeScreen() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0);

  useEffect(() => {
    const fetchUserData = async () => {
      console.log("🔍 [HOME] User state:", { uid: user?.uid, email: user?.email });
      if (!user?.uid) {
        console.log("⚠️ [HOME] No user UID, skipping data fetch");
        return;
      }
      
      setLoading(true);
      try {
        console.log("📡 [HOME] Fetching user data for:", user.uid);
        const userDoc = await getDoc(doc(db, "users", `user_${user.uid}`));
        if (userDoc.exists()) {
          setUserData(userDoc.data() as UserData);
          console.log("✅ [HOME] User data loaded");
        } else {
          console.log("⚠️ [HOME] User document doesn't exist");
        }
        // Also load game state for XP/level
        const game = await loadOrCreateGame(user.uid);
        setGameState(game);
        console.log("✅ [HOME] Game state loaded");
        const reqs = await getIncomingRequests(user.uid);
        setPendingRequests(reqs.length);
        console.log("✅ [HOME] Friend requests loaded:", reqs.length);
      } catch (error: unknown) {
        console.error("❌ [HOME] Error fetching user data:", error);
        Alert.alert("Connection Error", "Couldn't load your data. Try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user]);

  const cardWidth = (width - 48 - 14) / 2;

  return (
    <ScreenBackground>
      <ScrollView className="flex-1 z-10" showsVerticalScrollIndicator={false}>
        <View
          className="p-6 pb-10"
          style={{ paddingTop: Platform.OS === "web" ? 16 : 50 }}
        >
          {/* Header */}
          <View className="flex-row justify-between items-center mb-7 mt-2.5">
            <View>
              <Text className="text-[15px] text-text-secondary font-medium">
                Hello,
              </Text>
              <Text className="text-2xl font-extrabold text-white tracking-tight">
                {user?.displayName || "Eco Hero"}
              </Text>
            </View>
            <View className="w-12 h-12 rounded-full bg-primary items-center justify-center shadow-lg">
              <Text className="text-xl text-white font-bold">
                {user?.displayName?.charAt(0).toUpperCase() || "?"}
              </Text>
            </View>
          </View>

          {/* Points Card */}
          <View className="mb-8 rounded-2xl shadow-lg">
            <View className="bg-white/[0.07] rounded-2xl p-5 border border-white/10">
              <View className="flex-row justify-between items-start mb-4">
                <View>
                  <Text className="text-text-secondary text-[13px] font-medium mb-1.5">
                    Available Points
                  </Text>
                  <Text className="text-white text-5xl font-black tracking-tight">
                    {loading ? "..." : (gameState?.totalScore ?? userData?.totalPoints ?? 0).toLocaleString()}
                  </Text>
                </View>
                <TouchableOpacity
                  className="w-[52px] h-[52px] rounded-xl bg-primary/15 items-center justify-center"
                  onPress={() => router.push(ROUTES.SHOP)}
                >
                  <Text className="text-[26px]">💎</Text>
                  <Text className="text-[#C4B5FD] text-[13px] font-extrabold mt-0.5">
                    {gameState?.diamonds || 0}
                  </Text>
                </TouchableOpacity>
              </View>
              <View className="flex-row justify-between items-center mb-3">
                <View className="flex-row items-center bg-accent/10 px-3 py-1 rounded-full gap-1.5">
                  <Text className="text-accent text-[8px]">●</Text>
                  <Text className="text-accent text-xs font-bold">
                    Level {gameState?.level || 1} · {LEVEL_TITLES[gameState?.level || 1] || "Eco Novice"}
                  </Text>
                </View>
                <Text className="text-muted text-xs font-semibold">
                  {gameState?.xp || 0} / {getXPForNextLevel(gameState?.level || 1)} XP
                </Text>
              </View>
              <View className="h-1 bg-white/10 rounded overflow-hidden">
                <View
                  className="h-full bg-primary rounded"
                  style={{
                    width: `${getLevelProgress(gameState?.xp || 0, gameState?.level || 1) * 100}%`,
                  }}
                />
              </View>
            </View>
          </View>

          {/* Quick Actions */}
          <Text className="text-xl font-extrabold text-white mb-4 tracking-tight">
            Quick Actions
          </Text>
          <View className="flex-row flex-wrap justify-between mb-6">
            <TouchableOpacity
              className="bg-white/[0.06] p-4 rounded-2xl mb-3.5 border border-white/10"
              style={{ width: cardWidth }}
              onPress={() => router.push(ROUTES.GAME_SETUP)}
            >
              <View className="w-12 h-12 rounded-[14px] bg-primary/20 items-center justify-center mb-3.5">
                <Text className="text-2xl">🚀</Text>
              </View>
              <Text className="text-base font-bold text-white mb-0.5">
                Missions
              </Text>
              <Text className="text-xs text-muted font-medium">Play now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] p-4 rounded-2xl mb-3.5 border border-white/10"
              style={{ width: cardWidth }}
              onPress={() => router.push(ROUTES.SHOP)}
            >
              <View className="w-12 h-12 rounded-[14px] bg-violet-500/20 items-center justify-center mb-3.5">
                <Text className="text-2xl">💎</Text>
              </View>
              <Text className="text-base font-bold text-white mb-0.5">Shop</Text>
              <Text className="text-xs text-muted font-medium">
                Hints & Power‑ups
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] p-4 rounded-2xl mb-3.5 border border-white/10"
              style={{ width: cardWidth }}
              onPress={() => router.push("/(tabs)/leaderboard")}
            >
              <View className="w-12 h-12 rounded-[14px] bg-amber-400/20 items-center justify-center mb-3.5">
                <Text className="text-2xl">🏆</Text>
              </View>
              <Text className="text-base font-bold text-white mb-0.5">
                Rankings
              </Text>
              <Text className="text-xs text-muted font-medium">Leaderboard</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] p-4 rounded-2xl mb-3.5 border border-white/10"
              style={{ width: cardWidth }}
              onPress={() => router.push(ROUTES.ROOM)}
            >
              <View className="w-12 h-12 rounded-[14px] bg-violet-400/20 items-center justify-center mb-3.5">
                <Text className="text-2xl">👥</Text>
              </View>
              <Text className="text-base font-bold text-white mb-0.5">Play with Friends</Text>
              <Text className="text-xs text-muted font-medium">Create or join room</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] p-4 rounded-2xl mb-3.5 border border-white/10"
              style={{ width: cardWidth }}
              onPress={() => router.push(ROUTES.ACHIEVEMENTS)}
            >
              <View className="w-12 h-12 rounded-[14px] bg-amber-400/20 items-center justify-center mb-3.5">
                <Text className="text-2xl">🏅</Text>
              </View>
              <Text className="text-base font-bold text-white mb-0.5">Achievements</Text>
              <Text className="text-xs text-muted font-medium">
                {gameState?.achievements ? Object.keys(gameState.achievements).length : 0}/{ACHIEVEMENTS.length} unlocked
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] p-4 rounded-2xl mb-3.5 border border-white/10"
              style={{ width: cardWidth }}
              onPress={() => router.push(ROUTES.FRIENDS)}
            >
              <View className="w-12 h-12 rounded-[14px] bg-emerald-400/20 items-center justify-center mb-3.5">
                <Text className="text-2xl">🤝</Text>
              </View>
              <Text className="text-base font-bold text-white mb-0.5">Friends</Text>
              <Text className="text-xs text-muted font-medium">
                {pendingRequests > 0 ? `${pendingRequests} pending request${pendingRequests > 1 ? 's' : ''}` : 'Manage friends'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Play Territory CTA */}
          <TouchableOpacity
            className="bg-secondary rounded-2xl py-4 px-5 mb-8 shadow-lg"
            onPress={() => router.push(ROUTES.GAME_SETUP)}
          >
            <View className="flex-row items-center justify-center gap-2.5">
              <Text className="text-xl">🌍</Text>
              <Text className="text-slate-800 text-base font-extrabold">
                Play Territory of Care
              </Text>
            </View>
          </TouchableOpacity>

          {/* Achievements */}
          <TouchableOpacity
            className="flex-row justify-between items-center mb-4"
            onPress={() => router.push(ROUTES.ACHIEVEMENTS)}
          >
            <Text className="text-xl font-extrabold text-white tracking-tight">
              Achievements
            </Text>
            <Text className="text-muted text-sm font-semibold">
              {gameState?.achievements ? Object.keys(gameState.achievements).length : 0}/{ACHIEVEMENTS.length} · View all →
            </Text>
          </TouchableOpacity>
          <View className="gap-2.5">
            {(() => {
              const unlocked = gameState?.achievements ?? {};
              const recent = ACHIEVEMENTS
                .filter(a => unlocked[a.id])
                .sort((a, b) => (unlocked[b.id] || 0) - (unlocked[a.id] || 0))
                .slice(0, 3);
              const nextUp = ACHIEVEMENTS.find(a => !unlocked[a.id]);
              if (recent.length === 0 && nextUp) {
                return (
                  <TouchableOpacity
                    className="bg-white/[0.06] rounded-2xl p-4 flex-row items-center gap-3.5 border border-white/[0.06]"
                    onPress={() => router.push(ROUTES.ACHIEVEMENTS)}
                  >
                    <View className="w-11 h-11 rounded-xl bg-white/[0.06] items-center justify-center">
                      <Text className="text-[22px]">🔒</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-[15px] font-bold text-white/40">
                        {nextUp.name}
                      </Text>
                      <Text className="text-xs text-muted mt-0.5">
                        {nextUp.description}
                      </Text>
                    </View>
                    <View className="bg-white/[0.06] px-2.5 py-1 rounded-full">
                      <Text className="text-[13px] font-bold text-muted">💎 +{nextUp.diamondReward}</Text>
                    </View>
                  </TouchableOpacity>
                );
              }
              return recent.map(a => (
                <View key={a.id} className="bg-amber-400/[0.06] rounded-2xl p-4 flex-row items-center gap-3.5 border border-amber-400/[0.12]">
                  <View className="w-11 h-11 rounded-xl bg-amber-400/15 items-center justify-center">
                    <Text className="text-[22px]">{a.icon}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-bold text-white">
                      {a.name}
                    </Text>
                    <Text className="text-xs text-muted mt-0.5">
                      {a.description}
                    </Text>
                  </View>
                  <View className="bg-amber-400/10 px-2.5 py-1 rounded-full">
                    <Text className="text-[13px] font-bold text-amber-400">💎 +{a.diamondReward}</Text>
                  </View>
                </View>
              ));
            })()}
          </View>
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}
