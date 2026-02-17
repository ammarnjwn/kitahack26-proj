/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial dashboard and navigation setup
 * v1.1.0      2026-02-17    Azim      Premium Dashboard UI with Firestore integration
 * v1.2.0      2026-02-17    Azim      Cleaned up test buttons (commented out)
 * ***********************************************************************************
 */

// PREVIOUS CODE (Commented out as requested)
// import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
// import { router } from 'expo-router';
// import { ROUTES } from '../../src/navigation';
//
// export default function HomeScreen() {
//   return (
//     <ScrollView className="flex-1 bg-white">
//       <View className="px-6 py-8">
//         <Text className="text-3xl font-bold text-gray-900 mb-2">
//           Home
//         </Text>
//         <Text className="text-gray-600 mb-6">
//           Welcome to your app!
//         </Text>
//
//         <TouchableOpacity
//           className="bg-blue-500 rounded-lg py-4 px-6 mb-6"
//           onPress={() => router.push(ROUTES.PRODUCTS)}
//         >
//           <Text className="text-white font-semibold text-center text-lg">
//             View Products 🛍️
//           </Text>
//         </TouchableOpacity>
//
//         // Example cards
//         <View className="bg-blue-50 rounded-xl p-6 mb-4">
//           <Text className="text-xl font-semibold text-blue-900 mb-2">
//             🎯 Quick Start
//           </Text>
//           <Text className="text-blue-700">
//             Start building your features in the modules folder
//           </Text>
//         </View>
//
//         <View className="bg-green-50 rounded-xl p-6 mb-4">
//           <Text className="text-xl font-semibold text-green-900 mb-2">
//             📁 Modular Structure
//           </Text>
//           <Text className="text-green-700">
//             Organized by features for easy scaling
//           </Text>
//         </View>
//
//         <View className="bg-purple-50 rounded-xl p-6">
//           <Text className="text-xl font-semibold text-purple-900 mb-2">
//             🎨 Styled with NativeWind
//           </Text>
//           <Text className="text-purple-700">
//             Use Tailwind classes for styling
//           </Text>
//         </View>
//       </View>
//     </ScrollView>
//   );
// }

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase/config";
import { ROUTES } from "../../src/navigation";
import { useAuth } from "../../src/modules/auth";
import { testGenerateMissions } from "../../src/shared/services/ai";

const { width } = Dimensions.get("window");

export default function HomeScreen() {
  const { user } = useAuth();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

  const handleGenerateMissions = async () => {
    setGenLoading(true);
    try {
      await testGenerateMissions();
      Alert.alert("Success", "Check console for 15 generated missions!");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to generate missions");
    }
    setGenLoading(false);
  };

  useEffect(() => {
    const fetchUserData = async () => {
      if (user?.uid) {
        setLoading(true);
        try {
          // Match the "user_abc123" format from your screenshot
          const userDoc = await getDoc(doc(db, "users", `user_${user.uid}`));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchUserData();
  }, [user]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Hello,</Text>
              <Text style={styles.userName}>
                {user?.displayName || "Eco Hero"} 👋
              </Text>
            </View>
            <View style={styles.avatarMini}>
              <Text style={styles.avatarTextMini}>
                {user?.displayName?.charAt(0).toUpperCase() || "👤"}
              </Text>
            </View>
          </View>

          {/* Points Card */}
          <View style={styles.pointsCard}>
            <View style={styles.pointsContent}>
              <Text style={styles.pointsLabel}>Available Points</Text>
              <Text style={styles.pointsValue}>
                {loading
                  ? "..."
                  : userData?.totalPoints?.toLocaleString() || "0"}
              </Text>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>
                  Level {userData?.level || 1}:{" "}
                  {userData?.level > 3 ? "Earth Guardian" : "Eco Novice"}
                </Text>
              </View>
            </View>
            <View style={styles.pointsIcon}>
              <Text style={styles.pointsEmoji}>💎</Text>
            </View>
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: "#EFF6FF" }]}
              onPress={() => router.push(ROUTES.HOME)} // Placeholder for Missions
            >
              <View
                style={[styles.actionIconBox, { backgroundColor: "#3B82F6" }]}
              >
                <Text style={styles.actionEmoji}>🎮</Text>
              </View>
              <Text style={styles.actionLabel}>Missions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: "#ECFDF5" }]}
              onPress={() => router.push(ROUTES.PRODUCTS)}
            >
              <View
                style={[styles.actionIconBox, { backgroundColor: "#10B981" }]}
              >
                <Text style={styles.actionEmoji}>🛍️</Text>
              </View>
              <Text style={styles.actionLabel}>Market</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: "#FFF7ED" }]}
              onPress={() => router.push(ROUTES.PROFILE)}
            >
              <View
                style={[styles.actionIconBox, { backgroundColor: "#F59E0B" }]}
              >
                <Text style={styles.actionEmoji}>🏆</Text>
              </View>
              <Text style={styles.actionLabel}>Rankings</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: "#F5F3FF" }]}
              onPress={() => router.push(ROUTES.PROFILE)}
            >
              <View
                style={[styles.actionIconBox, { backgroundColor: "#8B5CF6" }]}
              >
                <Text style={styles.actionEmoji}>👥</Text>
              </View>
              <Text style={styles.actionLabel}>Social</Text>
            </TouchableOpacity>
          </View>

          {/* AI Mission Generator Test (Commented out as requested)
          <TouchableOpacity
            style={styles.aiButton}
            onPress={handleGenerateMissions}
            disabled={genLoading}
          >
            {genLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.aiButtonText}>
                🎮 Test AI Mission Generator
              </Text>
            )}
          </TouchableOpacity>
          */}

          {/* Achievement Highlight */}
          <Text style={styles.sectionTitle}>Recent Achievements</Text>
          <View style={styles.achievementList}>
            <View style={styles.achievementCard}>
              <View style={styles.achievementIcon}>
                <Text style={styles.achievementEmoji}>🌊</Text>
              </View>
              <View style={styles.achievementInfo}>
                <Text style={styles.achievementTitle}>Water Saver</Text>
                <Text style={styles.achievementDate}>Unlocked yesterday</Text>
              </View>
              <Text style={styles.achievementPoints}>+50 XP</Text>
            </View>

            <View style={styles.achievementCard}>
              <View style={styles.achievementIcon}>
                <Text style={styles.achievementEmoji}>♻️</Text>
              </View>
              <View style={styles.achievementInfo}>
                <Text style={styles.achievementTitle}>Recycle King</Text>
                <Text style={styles.achievementDate}>Unlocked 3 days ago</Text>
              </View>
              <Text style={styles.achievementPoints}>+100 XP</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
    marginTop: 10,
  },
  greeting: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
  },
  avatarMini: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  avatarTextMini: {
    fontSize: 20,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  pointsCard: {
    backgroundColor: "#111827",
    borderRadius: 24,
    padding: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8,
  },
  pointsContent: {
    flex: 1,
  },
  pointsLabel: {
    color: "#9CA3AF",
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 4,
  },
  pointsValue: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "800",
    marginBottom: 12,
  },
  levelBadge: {
    backgroundColor: "#374151",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    alignSelf: "flex-start",
  },
  levelText: {
    color: "#10B981",
    fontSize: 12,
    fontWeight: "bold",
  },
  pointsIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#1F2937",
    alignItems: "center",
    justifyContent: "center",
  },
  pointsEmoji: {
    fontSize: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 32,
  },
  actionCard: {
    width: (width - 48 - 15) / 2,
    padding: 20,
    borderRadius: 20,
    marginBottom: 15,
    alignItems: "center",
  },
  actionIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  actionEmoji: {
    fontSize: 24,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1F2937",
  },
  achievementList: {
    gap: 12,
  },
  achievementCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  achievementIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  achievementEmoji: {
    fontSize: 24,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
  },
  achievementDate: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  achievementPoints: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#10B981",
  },
  aiButton: {
    backgroundColor: "#10B981",
    borderRadius: 20,
    paddingVertical: 16,
    marginBottom: 32,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  aiButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
});
