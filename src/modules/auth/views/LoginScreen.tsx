/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial login/signup form implementation
 * v4.2.0      2026-02-21    Gemini    Clean login with Earth icon, styled back button
 * ***********************************************************************************
 */

import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "../hooks/useAuth";
import { ROUTES } from "../../../navigation";
import { COLORS, SHADOWS, RADII } from "../../../shared/theme";
import { ScreenBackground } from "../../../shared/ScreenBackground";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  const { login, loading, error, clearError, setError } = useAuth();

  const validateForm = (): boolean => {
    if (!email.trim()) {
      setError("Please enter your email");
      return false;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email address");
      return false;
    }
    if (!password) {
      setError("Please enter your password");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    try {
      clearError();
      await login({ email, password });
      router.replace(ROUTES.HOME);
    } catch (e: unknown) {
      console.error("Login error:", e);
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Back Button */}
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              disabled={loading}
              accessibilityLabel="Go back"
              accessibilityRole="button"
            >
              <View style={styles.backCircle}>
                <Text style={styles.backArrow}>‹</Text>
              </View>
            </TouchableOpacity>

            {/* Logo — small Earth */}
            <View style={styles.logoContainer}>
              <Image
                source={require("../../../../assets/images/earth.png")}
                style={styles.earthIcon}
                resizeMode="contain"
              />
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                Continue your eco-missions
              </Text>
            </View>

            {/* Form Card */}
            <View style={styles.card}>
              {error && (
                <View style={styles.errorContainer} accessibilityRole="alert">
                  <View style={styles.errorDot} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={styles.form}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>EMAIL ADDRESS</Text>
                  <View
                    style={[
                      styles.inputContainer,
                      focusedInput === "email" && styles.inputContainerFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.input}
                      placeholder="you@example.com"
                      placeholderTextColor={COLORS.textDarkSecondary}
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setFocusedInput("email")}
                      onBlur={() => setFocusedInput(null)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      editable={!loading}
                      accessibilityLabel="Email address"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>PASSWORD</Text>
                  <View
                    style={[
                      styles.inputContainer,
                      focusedInput === "password" && styles.inputContainerFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.input}
                      placeholder="••••••••"
                      placeholderTextColor={COLORS.textDarkSecondary}
                      value={password}
                      onChangeText={setPassword}
                      onFocus={() => setFocusedInput("password")}
                      onBlur={() => setFocusedInput(null)}
                      secureTextEntry
                      autoComplete="password"
                      editable={!loading}
                      accessibilityLabel="Password"
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.button, loading && styles.buttonDisabled]}
                  onPress={handleSubmit}
                  disabled={loading}
                  activeOpacity={0.8}
                  accessibilityLabel="Sign In"
                  accessibilityRole="button"
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.textDark} size="small" />
                  ) : (
                    <Text style={styles.buttonText}>Sign In</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Toggle */}
            <View style={styles.toggleContainer}>
              <Text style={styles.toggleText}>Don't have an account? </Text>
              <TouchableOpacity
                onPress={() => router.push(ROUTES.SIGNUP)}
                disabled={loading}
                accessibilityLabel="Sign Up"
                accessibilityRole="link"
              >
                <Text style={styles.toggleLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.footerText}>
              By continuing, you agree to our Terms & Privacy Policy
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  backButton: {
    marginBottom: 24,
    alignSelf: "flex-start",
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  backArrow: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "300",
    marginTop: -2,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 32,
    gap: 10,
  },
  earthIcon: {
    width: 64,
    height: 64,
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  card: {
    backgroundColor: COLORS.glassWhite,
    borderRadius: RADII.xl,
    padding: 24,
    marginBottom: 24,
    ...SHADOWS.soft,
  },
  errorContainer: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderLeftWidth: 4,
    borderLeftColor: COLORS.danger,
    borderRadius: RADII.sm,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  errorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
    marginRight: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 14,
    flex: 1,
  },
  form: {
    gap: 8,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textDarkSecondary,
    marginBottom: 8,
    letterSpacing: 1,
  },
  inputContainer: {
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.08)",
    borderRadius: RADII.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "rgba(0,0,0,0.02)",
  },
  inputContainerFocused: {
    borderColor: COLORS.primary,
    backgroundColor: "rgba(59,130,246,0.04)",
  },
  input: {
    fontSize: 16,
    color: COLORS.textDark,
  },
  button: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.md,
    paddingVertical: 16,
    marginTop: 8,
    ...SHADOWS.button,
    shadowColor: COLORS.secondary,
  },
  buttonDisabled: {
    backgroundColor: COLORS.textDarkSecondary,
  },
  buttonText: {
    color: COLORS.textDark,
    textAlign: "center",
    fontWeight: "800",
    fontSize: 16,
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  toggleText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  toggleLink: {
    color: COLORS.secondary,
    fontWeight: "bold",
    fontSize: 14,
  },
  footerText: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});
