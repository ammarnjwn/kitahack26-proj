import { Tabs, router } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { useEffect } from 'react';
import { useAuth } from '../../src/modules/auth';
import { ROUTES } from '../../src/navigation';

const TAB_ICONS: Record<string, string> = {
  home: '🏠',
  leaderboard: '🏆',
  profile: '👤',
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0C0F1D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: { color: '#FFF' },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainerActive: { backgroundColor: 'rgba(59,130,246,0.15)' },
  iconEmoji: { fontSize: 20 },
});

/** Tab icon with emoji — StyleSheet to avoid navigation update loop with NativeWind */
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
      <Text style={styles.iconEmoji}>{TAB_ICONS[name] || '●'}</Text>
    </View>
  );
}

const screenOptions = {
  tabBarActiveTintColor: '#FFC857',
  tabBarInactiveTintColor: 'rgba(255,255,255,0.4)' as const,
  headerShown: false,
  tabBarStyle: {
    backgroundColor: '#090C18',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 8,
    paddingBottom: 8,
    height: 65,
  },
  tabBarLabelStyle: { fontSize: 12, fontWeight: '600' as const },
};

const homeOptions = {
  title: 'Home',
  tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="home" focused={focused} />,
};
const leaderboardOptions = {
  title: 'Rankings',
  tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="leaderboard" focused={focused} />,
};
const profileOptions = {
  title: 'Profile',
  tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="profile" focused={focused} />,
};

export default function TabLayout() {
  const { user, loading } = useAuth();

  useEffect(() => {
    // If auth is not loading and there's no user, redirect to Welcome/Login
    if (!loading && !user) {
      router.replace(ROUTES.WELCOME);
    }
  }, [user, loading]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Syncing with Earth...</Text>
      </View>
    );
  }

  // If no user, don't render the tabs (useEffect will handle redirect)
  if (!user) return null;

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen name="index" options={homeOptions} />
      <Tabs.Screen name="leaderboard" options={leaderboardOptions} />
      <Tabs.Screen name="profile" options={profileOptions} />
    </Tabs>
  );
}
