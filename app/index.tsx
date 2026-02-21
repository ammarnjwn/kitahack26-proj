/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial registration and auth setup
 * v1.1.0      2026-02-17    Azim      Premium Welcome Screen UI overhaul
 * v4.1.0      2026-02-21    Gemini    Big Earth, no info card, clean layout
 * ***********************************************************************************
 */

import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  useWindowDimensions,
  Platform,
  Image,
} from "react-native";
import { router } from "expo-router";
import { ROUTES } from "../src/navigation";
import { useAuth } from "../src/modules/auth";
import { COLORS, SHADOWS, RADII } from "../src/shared/theme";
import { ScreenBackground } from "../src/shared/ScreenBackground";

export default function WelcomeScreen() {
  const { user, logout } = useAuth();
  const { width } = useWindowDimensions();

  const earthSize = Math.min(width * 1.5, 480);

  const onStartPress = () => {
    if (user) {
      router.push(ROUTES.HOME);
    } else {
      router.push(ROUTES.LOGIN);
    }
  };

  return (
    <ScreenBackground>
      <StatusBar barStyle="light-content" />

      <View style={styles.content}>
        {/* Title */}
        <View style={styles.topSection}>
          <Text style={styles.titleBold}>Territory</Text>
          <Text style={styles.titleLight}>of Care</Text>
          <Text style={styles.tagline}>Save the planet. Level up.</Text>
        </View>

        {/* User Status / Welcome Back */}
        {user && (
          <View style={styles.userBadge}>
            <Text style={styles.userBadgeText}>
              Welcome back, <Text style={{ fontWeight: "800", color: COLORS.secondary }}>{user.displayName || "Explorer"}</Text>
            </Text>
          </View>
        )}

        {/* Big Earth */}
        <View style={styles.earthSection}>
          <View style={[styles.earthGlow, { width: earthSize + 60, height: earthSize + 60, borderRadius: (earthSize + 60) / 2 }]} />
          <Image
            source={require("../assets/images/Rotating_earth_animated_transparent.gif")}
            style={{ width: earthSize, height: earthSize }}
            resizeMode="contain"
          />
        </View>

        {/* Auth Actions */}
        <View style={styles.actionSection}>
          {user ? (
            <>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push(ROUTES.HOME)}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryButtonText}>Go to Missions</Text>
                <View style={styles.arrowCircle}>
                  <Text style={styles.arrowText}>→</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryAction}
                onPress={() => router.push(ROUTES.PROFILE)}
              >
                <Text style={styles.secondaryActionText}>View Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.signOutButton}
                onPress={async () => {
                  try {
                    await logout();
                  } catch (e) {
                    console.error("Logout error:", e);
                  }
                }}
              >
                <Text style={styles.signOutText}>Not you? <Text style={{ fontWeight: "700", textDecorationLine: "underline" }}>Sign Out</Text></Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push(ROUTES.SIGNUP)}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryButtonText}>Get Started</Text>
                <View style={styles.arrowCircle}>
                  <Text style={styles.arrowText}>→</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.loginLink}
                onPress={() => router.push(ROUTES.LOGIN)}
              >
                <Text style={styles.loginLinkText}>
                  Already have an account? <Text style={{ color: COLORS.secondary, fontWeight: "800" }}>Sign In</Text>
                </Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={styles.footerText}>Built for KitaHack 2026</Text>
        </View>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
    paddingTop: Platform.OS === 'web' ? 16 : 50,
    paddingBottom: 60,
    zIndex: 10,
  },
  topSection: {
    alignItems: "flex-start",
  },
  titleBold: {
    fontSize: 52,
    fontWeight: "900",
    color: COLORS.textPrimary,
    letterSpacing: -1.5,
    lineHeight: 56,
  },
  titleLight: {
    fontSize: 52,
    fontWeight: "300",
    color: COLORS.secondary,
    letterSpacing: -1.5,
    lineHeight: 56,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 12,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  userBadge: {
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: RADII.full,
    alignSelf: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  userBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: "500",
  },
  earthSection: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
  },
  earthGlow: {
    position: "absolute",
    backgroundColor: 'rgba(59,130,246,0.07)',
  },
  actionSection: {
    gap: 16,
    alignItems: "center",
  },
  primaryButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.xl,
    paddingVertical: 18,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    ...SHADOWS.button,
    shadowColor: COLORS.secondary,
  },
  primaryButtonText: {
    color: COLORS.textDark,
    fontSize: 18,
    fontWeight: "800",
  },
  secondaryAction: {
    paddingVertical: 10,
  },
  secondaryActionText: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  loginLink: {
    marginTop: 10,
    paddingVertical: 10,
  },
  loginLinkText: {
    color: COLORS.textSecondary,
    fontSize: 15,
  },
  signOutButton: {
    marginTop: 8,
    paddingVertical: 10,
  },
  signOutText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: "500",
  },
  arrowCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: {
    color: COLORS.textDark,
    fontSize: 22,
    fontWeight: "bold",
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: "500",
    marginTop: 10,
  },
});
