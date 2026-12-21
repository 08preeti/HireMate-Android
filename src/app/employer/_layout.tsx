import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function EmployerLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { status, role, suspended } = useAuth();
  const isAuthRoute = pathname === '/employer/login' || pathname === '/employer/register';

  useEffect(() => {
    if (status === 'loading') return;
    if (suspended && status === 'authenticated') {
      router.replace('/account-suspended' as never);
      return;
    }
    if (!isAuthRoute && (status !== 'authenticated' || role !== 'employer')) {
      if (status === 'authenticated' && role === 'worker') {
        router.replace('/worker/dashboard');
      } else {
        router.replace('/employer/login');
      }
    }
  }, [status, role, suspended, isAuthRoute, router]);

  if (!isAuthRoute && (status === 'loading' || (status === 'authenticated' && role !== 'employer'))) {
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
        tabBarStyle: isAuthRoute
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
          title: 'Dashboard',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: 'Applications',
          tabBarLabel: 'Applications',
          tabBarIcon: ({ color, size }) => <Ionicons name="documents-outline" size={size} color={String(color)} />,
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
        name="post-job"
        options={{
          title: 'Post Job',
          tabBarLabel: 'Post Job',
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="business-outline" size={size} color={String(color)} />,
        }}
      />

      {/* Hidden / secondary employer routes */}
      <Tabs.Screen name="login" options={{ href: null }} />
      <Tabs.Screen name="register" options={{ href: null }} />
      <Tabs.Screen name="workers" options={{ href: null, title: 'Workers' }} />
      <Tabs.Screen name="work" options={{ href: null, title: 'Active & Completed Work' }} />
      <Tabs.Screen name="active-work" options={{ href: null, title: 'Active Work' }} />
      <Tabs.Screen name="completed-work" options={{ href: null, title: 'Completed Work' }} />
      <Tabs.Screen name="notifications" options={{ href: null, title: 'Notifications' }} />
      <Tabs.Screen name="reports" options={{ href: null, title: 'Reports' }} />
      <Tabs.Screen name="verification" options={{ href: null, title: 'Verification' }} />
      <Tabs.Screen name="my-jobs/[id]" options={{ href: null, title: 'Job Details' }} />
      <Tabs.Screen name="my-jobs/[id]/edit" options={{ href: null, title: 'Edit Job' }} />
    </Tabs>
  );
}
