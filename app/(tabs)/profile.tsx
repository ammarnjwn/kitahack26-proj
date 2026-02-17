/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial profile page and logout functionality
 * v1.1.0      2026-02-17    Azim      Premium Profile UI and Firestore stats retrieval
 * v1.2.0      2026-02-17    Azim      Updated logout redirection to Login page
 * v1.2.1      2026-02-17    Azim      Commented out email verification badges
 * ***********************************************************************************
 */

/* PREVIOUS CODE (Commented out as requested)
import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/modules/auth';
import { ROUTES } from '../../src/navigation';

export default function ProfileScreen() {
  const { user, logout, loading } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              router.replace(ROUTES.WELCOME);
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white px-6 py-8">
      <Text className="text-3xl font-bold text-gray-900 mb-6">
        Profile
      </Text>

      <View className="items-center mb-8">
        <View className="w-24 h-24 rounded-full bg-blue-500 items-center justify-center mb-4">
          <Text className="text-4xl">👤</Text>
        </View>
        <Text className="text-xl font-semibold text-gray-900">
          {user?.displayName || 'User'}
        </Text>
        <Text className="text-gray-600">
          {user?.email || 'No email'}
        </Text>
        {user?.emailVerified && (
          <View className="bg-green-100 px-3 py-1 rounded-full mt-2">
            <Text className="text-green-700 text-xs font-medium">✓ Verified</Text>
          </View>
        )}
      </View>

      <View className="gap-4">
        <TouchableOpacity className="bg-gray-100 rounded-lg p-4">
          <Text className="text-gray-900 font-medium">
            Edit Profile
          </Text>
        </TouchableOpacity>

        <TouchableOpacity className="bg-gray-100 rounded-lg p-4">
          <Text className="text-gray-900 font-medium">
            Settings
          </Text>
        </TouchableOpacity>

        <TouchableOpacity className="bg-gray-100 rounded-lg p-4">
          <Text className="text-gray-900 font-medium">
            Help & Support
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-red-500 rounded-lg p-4 mt-4"
          onPress={handleLogout}
          disabled={loading}
        >
          <Text className="text-white font-semibold text-center">
            Logout
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
*/

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { router } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase/config";
import { useAuth } from "../../src/modules/auth";
import { ROUTES } from "../../src/navigation";

export default function ProfileScreen() {
  const { user, logout, loading: authLoading } = useAuth();
  const [userData, setUserData] = useState<any>(null);
  const [fetchingData, setFetchingData] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      if (user?.uid) {
        setFetchingData(true);
        try {
          // Updated to match the "user_abc123" format from your screenshot
          const userDoc = await getDoc(doc(db, "users", `user_${user.uid}`));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
        } finally {
          setFetchingData(false);
        }
      }
    };

    fetchUserData();
  }, [user]);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
            router.replace(ROUTES.LOGIN);
          } catch (error: any) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  if (authLoading || fetchingData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Header - following index.tsx style */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Profile</Text>
              <Text style={styles.headerSubtitle}>
                Manage your account settings
              </Text>
            </View>
            <View style={styles.avatarMini}>
              <Text style={styles.avatarTextMini}>
                {user?.displayName?.charAt(0).toUpperCase() || "👤"}
              </Text>
            </View>
          </View>

          {/* Profile Card */}
          <View style={styles.profileCard}>
            {/* Avatar and Info */}
            <View style={styles.avatarSection}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user?.displayName?.charAt(0).toUpperCase() || "👤"}
                </Text>
              </View>
              <Text style={styles.userName}>{user?.displayName || "User"}</Text>
              <Text style={styles.userEmail}>{user?.email || "No email"}</Text>
              {/* Email Verification Badges (Commented out as requested)
            {user?.emailVerified ? (
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedIcon}>✓</Text>
                <Text style={styles.verifiedText}>Email Verified</Text>
              </View>
            ) : (
              <View style={styles.unverifiedBadge}>
                <Text style={styles.unverifiedIcon}>⚠</Text>
                <Text style={styles.unverifiedText}>Email Not Verified</Text>
              </View>
            )}
            */}
            </View>

            {/* Stats Row */}
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {userData?.missionsCompleted || 0}
                </Text>
                <Text style={styles.statLabel}>Missions</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: "#9333EA" }]}>
                  {userData?.totalPoints || 0}
                </Text>
                <Text style={styles.statLabel}>Points</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: "#10B981" }]}>
                  {userData?.streak || 0}
                </Text>
                <Text style={styles.statLabel}>Streak</Text>
              </View>
            </View>
          </View>

          {/* Menu Items */}
          <View style={styles.menuContainer}>
            {/* Edit Profile */}
            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: "#DBEAFE" }]}>
                <Text style={styles.menuEmoji}>✏️</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>Edit Profile</Text>
                <Text style={styles.menuSubtitle}>
                  Update your personal information
                </Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>

            {/* Settings */}
            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: "#F3E8FF" }]}>
                <Text style={styles.menuEmoji}>⚙️</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>Settings</Text>
                <Text style={styles.menuSubtitle}>
                  Preferences and notifications
                </Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>

            {/* Help & Support */}
            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: "#D1FAE5" }]}>
                <Text style={styles.menuEmoji}>💬</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>Help & Support</Text>
                <Text style={styles.menuSubtitle}>Get help or contact us</Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            disabled={authLoading}
            activeOpacity={0.8}
          >
            <Text style={styles.logoutText}>🚪 Logout</Text>
          </TouchableOpacity>

          {/* App Version */}
          <View style={styles.versionContainer}>
            <Text style={styles.versionText}>Territory of Care v1.0.0</Text>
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
  loadingContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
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
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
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
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 24,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarText: {
    fontSize: 48,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 12,
  },
  verifiedBadge: {
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  verifiedIcon: {
    color: "#047857",
    fontSize: 12,
    fontWeight: "bold",
    marginRight: 4,
  },
  verifiedText: {
    color: "#047857",
    fontSize: 12,
    fontWeight: "600",
  },
  unverifiedBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  unverifiedIcon: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "bold",
    marginRight: 4,
  },
  unverifiedText: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "600",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2563EB",
  },
  statLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: "#E5E7EB",
  },
  menuContainer: {
    gap: 12,
    marginBottom: 24,
  },
  menuItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  menuEmoji: {
    fontSize: 24,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    color: "#111827",
    fontWeight: "600",
    fontSize: 16,
  },
  menuSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 2,
  },
  menuChevron: {
    color: "#9CA3AF",
    fontSize: 24,
  },
  logoutButton: {
    backgroundColor: "#EF4444",
    borderRadius: 16,
    padding: 16,
    marginBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  logoutText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 16,
  },
  versionContainer: {
    alignItems: "center",
    paddingBottom: 24,
  },
  versionText: {
    color: "#9CA3AF",
    fontSize: 11,
  },
});
