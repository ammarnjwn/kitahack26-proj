/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial registration and auth setup
 * v1.1.0      2026-02-17    Azim      Premium Welcome Screen UI overhaul
 * v1.2.0      2026-02-17    Azim      Cleaned up test buttons (commented out)
 * ***********************************************************************************
 */

/* ORIGINAL CODE (Commented out as requested)
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { ROUTES } from '../src/navigation';
import { testGenerateMissions } from '../src/shared/services/ai';

export default function WelcomeScreen() {
  const [loading, setLoading] = useState(false);

  const handleGenerateMissions = async () => {
    setLoading(true);
    try {
      await testGenerateMissions();
      Alert.alert("Success", "Check console for 15 generated missions!");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to generate missions");
    }
    setLoading(false);
  };

  return (
    <View className="flex-1 items-center justify-center bg-white px-6">
      <Text className="text-4xl font-bold text-gray-900 mb-4">
        Welcome! 👋
      </Text>
      <Text className="text-lg text-gray-600 text-center mb-8">
        Get started with KitaHack26
      </Text>

      <TouchableOpacity
        className="bg-blue-500 rounded-lg py-4 px-8 w-full mb-4"
        onPress={() => router.push(ROUTES.LOGIN)}
      >
        <Text className="text-white text-center font-semibold text-lg">
          Login
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-gray-200 rounded-lg py-4 px-8 w-full mb-4"
        onPress={() => router.push(ROUTES.HOME)}
      >
        <Text className="text-gray-800 text-center font-semibold text-lg">
          Skip to App
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-green-500 rounded-lg py-4 px-8 w-full"
        onPress={handleGenerateMissions}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white text-center font-semibold text-lg">
            🎮 Generate 15 Missions
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
*/

import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { router } from "expo-router";
import { ROUTES } from "../src/navigation";
import { testGenerateMissions } from "../src/shared/services/ai";
import { useAuth } from "../src/modules/auth";

export default function WelcomeScreen() {
  const [genLoading, setGenLoading] = useState(false);
  const { user } = useAuth();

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

  const onStartPress = () => {
    if (user) {
      router.push(ROUTES.HOME);
    } else {
      router.push(ROUTES.LOGIN);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.content}>
        {/* Logo/Branding Section */}
        <View style={styles.logoSection}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoEmoji}>🌱</Text>
          </View>
          <Text style={styles.title}>Territory of Care</Text>
          <Text style={styles.subtitle}>Welcome to KitaHack 2026</Text>
        </View>

        {/* Welcome Message */}
        <View style={styles.messageSection}>
          <Text style={styles.welcomeText}>
            {user
              ? `Welcome back, ${user.displayName || "Hero"}! 👋`
              : "Join the mission! 👋"}
          </Text>
          <Text style={styles.descriptionText}>
            Gamifying sustainable living to heal our planet, one mission at a
            time.
          </Text>
        </View>

        {/* Actions Section */}
        <View style={styles.actionSection}>
          <TouchableOpacity style={styles.primaryButton} onPress={onStartPress}>
            <Text style={styles.primaryButtonText}>
              {user ? "Go to Missions" : "Get Started"}
            </Text>
          </TouchableOpacity>

          {/* Commented out as requested
          {!user && (
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push(ROUTES.HOME)}
            >
              <Text style={styles.secondaryButtonText}>Skip to App</Text>
            </TouchableOpacity>
          )}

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
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Built for KitaHack 2026</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: "space-between",
    paddingVertical: 60,
  },
  logoSection: {
    alignItems: "center",
    marginTop: 20,
  },
  logoBadge: {
    width: 100,
    height: 100,
    borderRadius: 30,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 8,
  },
  logoEmoji: {
    fontSize: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 5,
    fontWeight: "500",
  },
  messageSection: {
    alignItems: "center",
    paddingHorizontal: 10,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    textAlign: "center",
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 16,
    color: "#4B5563",
    textAlign: "center",
    lineHeight: 24,
  },
  actionSection: {
    gap: 16,
    width: "100%",
  },
  primaryButton: {
    backgroundColor: "#2563EB",
    borderRadius: 16,
    paddingVertical: 18,
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  secondaryButton: {
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  secondaryButtonText: {
    color: "#374151",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  aiButton: {
    backgroundColor: "#10B981",
    borderRadius: 16,
    paddingVertical: 18,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  aiButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#9CA3AF",
    fontWeight: "500",
  },
});
