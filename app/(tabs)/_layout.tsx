import { Tabs, router } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { useEffect } from 'react';
import { COLORS } from '../../src/shared/theme';
import { useAuth } from '../../src/modules/auth';
import { ROUTES } from '../../src/navigation';

/** Tab icon with emoji */
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    home: '🏠',
    leaderboard: '🏆',
    profile: '👤',
  };

  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
      <Text style={styles.iconEmoji}>{icons[name] || '●'}</Text>
    </View>
  );
}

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
      <View style={{ flex: 1, backgroundColor: '#0C0F1D', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#FFF' }}>Syncing with Earth...</Text>
      </View>
    );
  }

  // If no user, don't render the tabs (useEffect will handle redirect)
  if (!user) return null;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.4)',
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon name="home" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: 'Rankings',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon name="leaderboard" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon name="profile" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#090C18',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 8,
    paddingBottom: 8,
    height: 65,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainerActive: {
    backgroundColor: 'rgba(59,130,246,0.15)',
  },
  iconEmoji: {
    fontSize: 20,
  },
});
