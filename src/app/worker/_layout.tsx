import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function WorkerLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { status, role, suspended } = useAuth();
  const isLoginRoute = pathname === '/worker/login';

  useEffect(() => {
    if (status === 'loading') return;
    if (suspended && status === 'authenticated') {
      router.replace('/account-suspended' as never);
      return;
    }
    if (!isLoginRoute && (status !== 'authenticated' || role !== 'worker')) {
      if (status === 'authenticated' && role === 'employer') {
        router.replace('/employer/dashboard');
      } else {
        router.replace('/worker/login');
      }
    }
  }, [status, role, suspended, isLoginRoute, router]);

  if (!isLoginRoute && (status === 'loading' || (status === 'authenticated' && role !== 'worker'))) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.light.background }}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.light.primary,
        tabBarInactiveTintColor: Colors.light.textMuted,
        tabBarStyle: isLoginRoute
          ? { display: 'none' }
          : {
              backgroundColor: Colors.light.surface,
              borderTopColor: Colors.light.border,
              height: 62,
              paddingTop: 7,
              paddingBottom: 7,
            },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: 'Find Jobs',
          tabBarLabel: 'Find Jobs',
          tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="my-jobs"
        options={{
          title: 'My Jobs',
          tabBarLabel: 'My Jobs',
          tabBarIcon: ({ color, size }) => <Ionicons name="briefcase-outline" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Notifications',
          tabBarLabel: 'Alerts',
          tabBarIcon: ({ color, size }) => <Ionicons name="notifications-outline" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={String(color)} />,
        }}
      />

      {/* Hidden / secondary worker routes */}
      <Tabs.Screen name="login" options={{ href: null }} />
      <Tabs.Screen name="verification" options={{ href: null }} />
      <Tabs.Screen name="jobs/[id]" options={{ href: null }} />
      <Tabs.Screen name="my-jobs/[id]" options={{ href: null }} />
      <Tabs.Screen name="job-offers" options={{ href: null }} />
      <Tabs.Screen name="my-applications" options={{ href: null }} />
      <Tabs.Screen name="active-work" options={{ href: null }} />
      <Tabs.Screen name="work-history" options={{ href: null }} />
      <Tabs.Screen name="navigate" options={{ href: null }} />
      <Tabs.Screen name="ai-suggestions" options={{ href: null }} />
      <Tabs.Screen name="reports" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="help" options={{ href: null }} />
    </Tabs>
  );
}
