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
  Platform,
  Modal,
  TextInput,
  Image,
  Switch,
} from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase/config";
import { useAuth } from "../../src/modules/auth";
import { ROUTES } from "../../src/navigation";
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
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <ScreenBackground>
      <ScrollView className="flex-1 z-10" showsVerticalScrollIndicator={false}>
        <View
          className="p-6 pb-10"
          style={{ paddingTop: Platform.OS === "web" ? 16 : 50 }}
        >
          <View className="mb-7 mt-2.5">
            <Text className="text-[26px] font-extrabold text-white tracking-tight">Profile</Text>
            <Text className="text-sm text-text-secondary font-medium">Manage your account</Text>
          </View>

          <View className="bg-white/[0.06] rounded-2xl p-6 mb-6 border border-white/10 shadow-lg">
            <View className="items-center mb-6">
              <TouchableOpacity
                className="w-[88px] h-[88px] rounded-full bg-primary items-center justify-center mb-4 shadow-lg"
                onPress={handlePickImage}
              >
                {user?.photoURL && !user.photoURL.startsWith("blob:") ? (
                  <Image source={{ uri: user.photoURL }} className="w-full h-full rounded-full" />
                ) : (
                  <Text className="text-white text-[40px] font-bold">
                    {user?.displayName?.charAt(0).toUpperCase() || "?"}
                  </Text>
                )}
                <View className="absolute bottom-0 right-0 bg-secondary w-[26px] h-[26px] rounded-[13px] items-center justify-center border-2 border-background">
                  <Text className="text-black text-lg font-bold mt-[-2px]">+</Text>
                </View>
              </TouchableOpacity>
              <Text className="text-2xl font-extrabold text-white mb-1">{user?.displayName || "User"}</Text>
              <Text className="text-sm text-text-secondary">{user?.email || "No email"}</Text>
            </View>

            <View className="flex-row justify-around pt-5 border-t border-white/10">
              <View className="items-center">
                <Text className="text-xl mb-1.5">🚀</Text>
                <Text className="text-[26px] font-black text-primary">{userData?.missionsCompleted || 0}</Text>
                <Text className="text-[11px] text-muted mt-1 font-semibold tracking-wide">Missions</Text>
              </View>
              <View className="w-px bg-white/10" />
              <View className="items-center">
                <Text className="text-xl mb-1.5">💎</Text>
                <Text className="text-[26px] font-black text-secondary">{userData?.totalPoints || 0}</Text>
                <Text className="text-[11px] text-muted mt-1 font-semibold tracking-wide">Points</Text>
              </View>
              <View className="w-px bg-white/10" />
              <View className="items-center">
                <Text className="text-xl mb-1.5">🔥</Text>
                <Text className="text-[26px] font-black text-accent">{userData?.streak || 0}</Text>
                <Text className="text-[11px] text-muted mt-1 font-semibold tracking-wide">Streak</Text>
              </View>
            </View>
          </View>

          <View className="gap-2.5 mb-6">
            <TouchableOpacity
              className="bg-white/[0.06] rounded-2xl p-4 flex-row items-center border border-white/[0.06]"
              onPress={() => {
                setNewName(user?.displayName || "");
                setShowEditModal(true);
              }}
            >
              <View className="w-11 h-11 rounded-xl bg-primary/15 items-center justify-center mr-3.5">
                <Text className="text-xl">✏️</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Edit Profile</Text>
                <Text className="text-muted text-xs mt-0.5">Update your info</Text>
              </View>
              <Text className="text-muted text-2xl font-light">›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] rounded-2xl p-4 flex-row items-center border border-white/[0.06]"
              onPress={() => setShowSettingsModal(true)}
            >
              <View className="w-11 h-11 rounded-xl bg-violet-400/15 items-center justify-center mr-3.5">
                <Text className="text-xl">⚙️</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Settings</Text>
                <Text className="text-muted text-xs mt-0.5">Preferences & notifications</Text>
              </View>
              <Text className="text-muted text-2xl font-light">›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white/[0.06] rounded-2xl p-4 flex-row items-center border border-white/[0.06]"
              onPress={() => setShowHelpModal(true)}
            >
              <View className="w-11 h-11 rounded-xl bg-accent/15 items-center justify-center mr-3.5">
                <Text className="text-xl">💬</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Help & Support</Text>
                <Text className="text-muted text-xs mt-0.5">Get help or contact us</Text>
              </View>
              <Text className="text-muted text-2xl font-light">›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-danger/10 rounded-2xl p-4 flex-row items-center border border-danger/15 mt-3"
              onPress={handleLogout}
            >
              <View className="w-11 h-11 rounded-xl bg-danger/15 items-center justify-center mr-3.5">
                <Text className="text-xl">🚪</Text>
              </View>
              <View className="flex-1">
                <Text className="text-danger font-bold text-base">Logout</Text>
                <Text className="text-muted text-xs mt-0.5">Sign out of your account</Text>
              </View>
              <Text className="text-danger text-2xl font-light">›</Text>
            </TouchableOpacity>
          </View>

          <View className="items-center pb-6">
            <Text className="text-muted text-[11px]">Territory of Care v4.3.1</Text>
          </View>
        </View>
      </ScrollView>

      {/* --- MODALS --- */}

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/85 justify-center p-5">
          <View className="bg-[#1A1B2E] rounded-2xl p-6 border border-white/15 shadow-lg">
            <Text className="text-2xl font-extrabold text-white mb-6">Edit Profile</Text>
            <View className="mb-6">
              <Text className="text-white text-sm mb-2.5 font-bold">Display Name</Text>
              <TextInput
                className="bg-white/5 rounded-2xl px-4 py-4 text-white text-base border border-white/20"
                value={newName}
                onChangeText={setNewName}
                placeholder="Enter your name"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>
            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 py-4 rounded-2xl items-center justify-center bg-white/5"
                onPress={() => setShowEditModal(false)}
              >
                <Text className="text-text-secondary font-semibold">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 py-4 rounded-2xl items-center justify-center bg-primary"
                onPress={handleSaveProfile}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text className="text-white font-bold">Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Settings Modal */}
      <Modal visible={showSettingsModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/85 justify-center p-5">
          <View className="bg-[#1A1B2E] rounded-2xl p-6 border border-white/15 shadow-lg">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-extrabold text-white">Settings</Text>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)}>
                <Text className="text-white text-2xl font-bold p-1">✕</Text>
              </TouchableOpacity>
            </View>
            <View className="gap-4">
              <View className="flex-row justify-between items-center py-3 border-b border-white/5">
                <View className="flex-row items-center flex-1">
                  <Text className="text-2xl mr-4">🔊</Text>
                  <View>
                    <Text className="text-white text-base font-semibold">Sound Effects</Text>
                    <Text className="text-muted text-xs">Game sounds and UX feedback</Text>
                  </View>
                </View>
                <Switch
                  value={soundEnabled}
                  onValueChange={setSoundEnabled}
                  trackColor={{ false: "#333", true: "#3B82F6" }}
                  thumbColor="#FFF"
                />
              </View>
              <View className="flex-row justify-between items-center py-3 border-b border-white/5">
                <View className="flex-row items-center flex-1">
                  <Text className="text-2xl mr-4">🔔</Text>
                  <View>
                    <Text className="text-white text-base font-semibold">Notifications</Text>
                    <Text className="text-muted text-xs">Updates and reminders</Text>
                  </View>
                </View>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: "#333", true: "#3B82F6" }}
                  thumbColor="#FFF"
                />
              </View>
              <View className="flex-row justify-between items-center py-3 border-b border-white/5">
                <View className="flex-row items-center flex-1">
                  <Text className="text-2xl mr-4">🌙</Text>
                  <View>
                    <Text className="text-white text-base font-semibold">Dark Mode</Text>
                    <Text className="text-muted text-xs">System (Always On)</Text>
                  </View>
                </View>
                <Switch value={true} disabled trackColor={{ false: "#333", true: "#3B82F6" }} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Help Modal */}
      <Modal visible={showHelpModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/85 justify-center p-5">
          <View className="bg-[#1A1B2E] rounded-2xl p-6 border border-white/15 shadow-lg">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-extrabold text-white">Help & Support</Text>
              <TouchableOpacity onPress={() => setShowHelpModal(false)}>
                <Text className="text-white text-2xl font-bold p-1">✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} className="max-h-[450px]">
              <View className="mb-7">
                <Text className="text-secondary text-xl font-extrabold mb-4">Frequently Asked Questions</Text>
                <View className="mb-3 bg-white/[0.06] p-4 rounded-2xl border border-white/5">
                  <Text className="text-white font-extrabold text-[15px] mb-1.5">How do I earn diamonds?</Text>
                  <Text className="text-text-secondary text-sm leading-5">Complete missions with high star ratings. Every star earned gives you diamonds!</Text>
                </View>
                <View className="mb-3 bg-white/[0.06] p-4 rounded-2xl border border-white/5">
                  <Text className="text-white font-extrabold text-[15px] mb-1.5">What are power-ups?</Text>
                  <Text className="text-text-secondary text-sm leading-5">Power-ups help you solve puzzles or boost your score. Buy them in the Shop!</Text>
                </View>
                <View className="mb-3 bg-white/[0.06] p-4 rounded-2xl border border-white/5">
                  <Text className="text-white font-extrabold text-[15px] mb-1.5">Can I reset my progress?</Text>
                  <Text className="text-text-secondary text-sm leading-5">Yes, use the reset icon in the Territory Map screen.</Text>
                </View>
              </View>
              <View className="mb-7">
                <Text className="text-secondary text-xl font-extrabold mb-4">Contact Us</Text>
                <Text className="text-white text-[15px] mb-2.5 font-semibold">Email: support@territoryofcare.com</Text>
                <Text className="text-white text-[15px] mb-2.5 font-semibold">Discord: TerritoryOfCare#1234</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenBackground>
  );
}

