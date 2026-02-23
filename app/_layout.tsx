// ⚠️ MUST be first import — patches AbortSignal.any for Hermes (React Native)
// firebase/ai relies on AbortSignal.any which doesn't exist in Hermes
import 'abortcontroller-polyfill/dist/abortcontroller-polyfill-only';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import "../global.css";

const stackScreenOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: '#0C0F1D' as const },
};

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
