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
  StatusBar,
  useWindowDimensions,
  Platform,
  Image,
} from "react-native";
import { router } from "expo-router";
import { ROUTES } from "../src/navigation";
import { useAuth } from "../src/modules/auth";
import { ScreenBackground } from "../src/shared/ScreenBackground";

export default function WelcomeScreen() {
  const { user, logout } = useAuth();
  const { width } = useWindowDimensions();

  const earthSize = Math.min(width * 1.5, 300);

  return (
    <ScreenBackground>
      <StatusBar barStyle="light-content" />

      <View
        className="flex-1 px-7 justify-between pb-14 pt-12 z-10"
        style={{ paddingTop: Platform.OS === "web" ? 16 : 50 }}
      >
        {/* Title */}
        <View className="items-start">
          <Text className="text-[52px] font-black text-white tracking-tight leading-[56px]">
            Territory
          </Text>
          <Text className="text-[52px] font-light text-secondary tracking-tight leading-[56px]">
            of Care
          </Text>
          <Text className="text-[15px] text-text-secondary mt-3 font-medium tracking-wide">
            Save the planet. Level up.
          </Text>
        </View>

        {/* User Status / Welcome Back */}
        {user && (
          <View className="bg-white/5 py-2.5 px-4 rounded-full self-center border border-white/10">
            <Text className="text-text-secondary text-sm font-medium">
              Welcome back,{" "}
              <Text className="font-extrabold text-secondary">
                {user.displayName || "Explorer"}
              </Text>
            </Text>
          </View>
        )}

        {/* Big Earth */}
        <View className="items-center justify-center my-5">
          <View
            className="absolute bg-primary/10"
            style={{
              width: earthSize + 2,
              height: earthSize + 2,
              borderRadius: (earthSize + 2) / 2,
            }}
          />
          <Image
            source={require("../assets/images/Rotating_earth_animated_transparent.gif")}
            style={{ width: earthSize, height: earthSize }}
            resizeMode="contain"
          />
        </View>

        {/* Auth Actions */}
        <View className="gap-4 items-center">
          {user ? (
            <>
              <TouchableOpacity
                className="bg-secondary rounded-2xl py-5 px-7 flex-row items-center justify-between w-full shadow-lg"
                onPress={() => router.push(ROUTES.HOME)}
                activeOpacity={0.85}
              >
                <Text className="text-slate-800 text-lg font-extrabold">
                  Go to Missions
                </Text>
                <View className="w-10 h-10 rounded-full bg-black/10 items-center justify-center">
                  <Text className="text-slate-800 text-xl font-bold">→</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                className="py-2.5"
                onPress={() => router.push(ROUTES.PROFILE)}
              >
                <Text className="text-text-secondary text-[15px] font-semibold underline">
                  View Profile
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="mt-2 py-2.5"
                onPress={async () => {
                  try {
                    await logout();
                  } catch (e) {
                    console.error("Logout error:", e);
                  }
                }}
              >
                <Text className="text-muted text-sm font-medium">
                  Not you? <Text className="font-bold underline">Sign Out</Text>
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                className="bg-secondary rounded-2xl py-5 px-7 flex-row items-center justify-between w-full shadow-lg"
                onPress={() => router.push(ROUTES.SIGNUP)}
                activeOpacity={0.85}
              >
                <Text className="text-slate-800 text-lg font-extrabold">
                  Get Started
                </Text>
                <View className="w-10 h-10 rounded-full bg-black/10 items-center justify-center">
                  <Text className="text-slate-800 text-xl font-bold">→</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                className="mt-2.5 py-2.5"
                onPress={() => router.push(ROUTES.LOGIN)}
              >
                <Text className="text-text-secondary text-[15px]">
                  Already have an account?{" "}
                  <Text className="text-secondary font-extrabold">Sign In</Text>
                </Text>
              </TouchableOpacity>
            </>
          )}

          <Text className="text-text-secondary text-xs font-medium mt-2.5">
            Built for KitaHack 2026
          </Text>
        </View>
      </View>
    </ScreenBackground>
  );
}
