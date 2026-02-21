/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial profile page and logout functionality
 * v4.3.0      2026-02-21    Gemini    Polished profile with dark glass cards and emojis
 * ***********************************************************************************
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
  Platform,
  Modal,
  TextInput,
  Image,
  Switch,
} from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase/config";
import { useAuth } from "../../src/modules/auth";
import { ROUTES } from "../../src/navigation";
import { COLORS, SHADOWS, RADII } from "../../src/shared/theme";
import { ScreenBackground } from "../../src/shared/ScreenBackground";
import type { UserData } from "../../src/shared/types";

export default function ProfileScreen() {
  const { user, login, signup, logout, updateProfile, loading: authLoading } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [fetchingData, setFetchingData] = useState(false);

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Edit fields
  const [newName, setNewName] = useState(user?.displayName || "");
  const [isSaving, setIsSaving] = useState(false);

  // Settings states
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      if (user?.uid) {
        setFetchingData(true);
        try {
          const userDoc = await getDoc(doc(db, "users", `user_${user.uid}`));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          }
        } catch (error: unknown) {
          console.error("Error fetching user data:", error);
          Alert.alert("Connection Error", "Couldn't load your profile data.");
        } finally {
          setFetchingData(false);
        }
      }
    };
    fetchUserData();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!newName.trim()) {
      Alert.alert("Error", "Name cannot be empty");
      return;
    }
    setIsSaving(true);
    try {
      await updateProfile({ displayName: newName.trim() });
      setShowEditModal(false);
      Alert.alert("Success", "Profile updated successfully!");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0].uri) {
      setIsSaving(true);
      try {
        await updateProfile({ photoURL: result.assets[0].uri });
        Alert.alert("Success", "Profile photo updated!");
      } catch (error: any) {
        Alert.alert("Error", error.message || "Failed to update photo");
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
            // Auth guard in _layout.tsx will handle redirection
          } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : "Logout failed";
            Alert.alert("Error", msg);
          }
        },
      },
    ]);
  };

  if (authLoading || fetchingData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScreenBackground>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Profile</Text>
            <Text style={styles.headerSubtitle}>Manage your account</Text>
          </View>

          {/* Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatarSection}>
              <TouchableOpacity style={styles.avatar} onPress={handlePickImage}>
                {user?.photoURL ? (
                  <Image source={{ uri: user.photoURL }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarText}>
                    {user?.displayName?.charAt(0).toUpperCase() || "?"}
                  </Text>
                )}
                <View style={styles.editBadge}>
                  <Text style={styles.editBadgeText}>+</Text>
                </View>
              </TouchableOpacity>
              <Text style={styles.userName}>{user?.displayName || "User"}</Text>
              <Text style={styles.userEmail}>{user?.email || "No email"}</Text>
            </View>

            {/* Stats Row */}
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statEmoji}>🚀</Text>
                <Text style={styles.statValue}>
                  {userData?.missionsCompleted || 0}
                </Text>
                <Text style={styles.statLabel}>Missions</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statEmoji}>💎</Text>
                <Text style={[styles.statValue, { color: COLORS.secondary }]}>
                  {userData?.totalPoints || 0}
                </Text>
                <Text style={styles.statLabel}>Points</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statEmoji}>🔥</Text>
                <Text style={[styles.statValue, { color: COLORS.accent }]}>
                  {userData?.streak || 0}
                </Text>
                <Text style={styles.statLabel}>Streak</Text>
              </View>
            </View>
          </View>

          {/* Menu Items */}
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={() => {
              setNewName(user?.displayName || "");
              setShowEditModal(true);
            }}>
              <View style={[styles.menuIcon, { backgroundColor: "rgba(59,130,246,0.15)" }]}>
                <Text style={styles.menuEmoji}>✏️</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>Edit Profile</Text>
                <Text style={styles.menuSubtitle}>Update your info</Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => setShowSettingsModal(true)}>
              <View style={[styles.menuIcon, { backgroundColor: "rgba(167,139,250,0.15)" }]}>
                <Text style={styles.menuEmoji}>⚙️</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>Settings</Text>
                <Text style={styles.menuSubtitle}>Preferences & notifications</Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => setShowHelpModal(true)}>
              <View style={[styles.menuIcon, { backgroundColor: "rgba(16,185,129,0.15)" }]}>
                <Text style={styles.menuEmoji}>💬</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>Help & Support</Text>
                <Text style={styles.menuSubtitle}>Get help or contact us</Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuItem, { marginTop: 12, backgroundColor: "rgba(239, 68, 68, 0.08)" }]}
              onPress={handleLogout}
            >
              <View style={[styles.menuIcon, { backgroundColor: "rgba(239, 68, 68, 0.15)" }]}>
                <Text style={styles.menuEmoji}>🚪</Text>
              </View>
              <View style={styles.menuContent}>
                <Text style={[styles.menuTitle, { color: COLORS.danger }]}>Logout</Text>
                <Text style={styles.menuSubtitle}>Sign out of your account</Text>
              </View>
              <Text style={[styles.menuChevron, { color: COLORS.danger }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Version */}
          <View style={styles.versionContainer}>
            <Text style={styles.versionText}>Territory of Care v4.3.1</Text>
          </View>
        </View>
      </ScrollView>

      {/* --- MODALS --- */}

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Display Name</Text>
              <TextInput
                style={styles.textInput}
                value={newName}
                onChangeText={setNewName}
                placeholder="Enter your name"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveProfile}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Settings Modal */}
      <Modal visible={showSettingsModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.settingsList}>
              <View style={styles.settingItem}>
                <View style={styles.settingLeft}>
                  <Text style={styles.settingEmoji}>🔊</Text>
                  <View>
                    <Text style={styles.settingTitle}>Sound Effects</Text>
                    <Text style={styles.settingDesc}>Game sounds and UX feedback</Text>
                  </View>
                </View>
                <Switch
                  value={soundEnabled}
                  onValueChange={setSoundEnabled}
                  trackColor={{ false: "#333", true: COLORS.primary }}
                  thumbColor="#FFF"
                />
              </View>

              <View style={styles.settingItem}>
                <View style={styles.settingLeft}>
                  <Text style={styles.settingEmoji}>🔔</Text>
                  <View>
                    <Text style={styles.settingTitle}>Notifications</Text>
                    <Text style={styles.settingDesc}>Updates and reminders</Text>
                  </View>
                </View>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: "#333", true: COLORS.primary }}
                  thumbColor="#FFF"
                />
              </View>

              <View style={styles.settingItem}>
                <View style={styles.settingLeft}>
                  <Text style={styles.settingEmoji}>🌙</Text>
                  <View>
                    <Text style={styles.settingTitle}>Dark Mode</Text>
                    <Text style={styles.settingDesc}>System (Always On)</Text>
                  </View>
                </View>
                <Switch value={true} disabled trackColor={{ false: "#333", true: COLORS.primary }} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Help Modal */}
      <Modal visible={showHelpModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Help & Support</Text>
              <TouchableOpacity onPress={() => setShowHelpModal(false)}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.helpScroll}>
              <View style={styles.helpSection}>
                <Text style={styles.helpHeader}>Frequently Asked Questions</Text>

                <View style={styles.faqItem}>
                  <Text style={styles.faqQuestion}>How do I earn diamonds?</Text>
                  <Text style={styles.faqAnswer}>Complete missions with high star ratings. Every star earned gives you diamonds!</Text>
                </View>

                <View style={styles.faqItem}>
                  <Text style={styles.faqQuestion}>What are power-ups?</Text>
                  <Text style={styles.faqAnswer}>Power-ups help you solve puzzles or boost your score. Buy them in the Shop!</Text>
                </View>

                <View style={styles.faqItem}>
                  <Text style={styles.faqQuestion}>Can I reset my progress?</Text>
                  <Text style={styles.faqAnswer}>Yes, use the reset icon in the Territory Map screen.</Text>
                </View>
              </View>

              <View style={styles.helpSection}>
                <Text style={styles.helpHeader}>Contact Us</Text>
                <Text style={styles.helpText}>Email: support@territoryofcare.com</Text>
                <Text style={styles.helpText}>Discord: TerritoryOfCare#1234</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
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
    marginBottom: 28,
    marginTop: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },

  // Profile Card — dark glass
  profileCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADII.xl,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    ...SHADOWS.glow,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 24,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    ...SHADOWS.glow,
  },
  avatarText: {
    fontSize: 40,
    color: "#FFF",
    fontWeight: "bold",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 44,
  },
  editBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.secondary,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  editBadgeText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: -2,
  },
  userName: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Stats
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  statItem: {
    alignItems: "center",
  },
  statEmoji: {
    fontSize: 20,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 26,
    fontWeight: "900",
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
  },

  // Menu Items — dark glass
  menuContainer: {
    gap: 10,
    marginBottom: 24,
  },
  menuItem: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADII.lg,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  menuEmoji: {
    fontSize: 20,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    color: COLORS.textPrimary,
    fontWeight: "700",
    fontSize: 16,
  },
  menuSubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  menuChevron: {
    color: COLORS.textMuted,
    fontSize: 24,
    fontWeight: "300",
  },

  // Logout
  logoutButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: RADII.lg,
    padding: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.15)",
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 16,
  },

  // Version
  versionContainer: {
    alignItems: "center",
    paddingBottom: 24,
  },
  versionText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)", // Darker overlay for better focus
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#1A1B2E", // Solid dark background for readability
    borderRadius: RADII.xl,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    ...SHADOWS.glow,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  closeIcon: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "bold",
    padding: 4,
  },

  // Inputs
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    color: COLORS.textPrimary, // Brighter label
    fontSize: 14,
    marginBottom: 10,
    fontWeight: "700",
  },
  textInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: RADII.md,
    padding: 18,
    color: "#FFF",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },

  // Modal Buttons
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    padding: 16,
    borderRadius: RADII.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtn: {
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
  },
  saveBtnText: {
    color: "#FFF",
    fontWeight: "bold",
  },

  // Settings Styles
  settingsList: {
    gap: 16,
  },
  settingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingEmoji: {
    fontSize: 24,
    marginRight: 16,
  },
  settingTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  settingDesc: {
    color: COLORS.textMuted,
    fontSize: 12,
  },

  // Help Styles
  helpScroll: {
    maxHeight: 450,
  },
  helpSection: {
    marginBottom: 28,
  },
  helpHeader: {
    color: COLORS.secondary,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 16,
  },
  faqItem: {
    marginBottom: 12,
    backgroundColor: "rgba(255,255,255,0.06)", // Slightly more visible
    padding: 16,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  faqQuestion: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 15,
    marginBottom: 6,
  },
  faqAnswer: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  helpText: {
    color: "#FFF", // Bright white for contact info
    fontSize: 15,
    marginBottom: 10,
    fontWeight: "600",
  },
});
