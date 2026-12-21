import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Colors } from '../../constants/theme';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { admin, status, restoreSession } = useAdminAuth();
  const isPublicAdminRoute = pathname === '/admin/login' || pathname === '/admin/recover';

  useEffect(() => {
    if (isPublicAdminRoute) return;
    if (status === 'unauthenticated' && !admin) {
      void restoreSession().then((restored) => {
        if (!restored) {
          router.replace('/admin/login');
        }
      });
    }
  }, [isPublicAdminRoute, status, admin, restoreSession, router]);

  if (!isPublicAdminRoute && status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.light.background }}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: '#F9FAFB',
        },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="recover" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="workers" />
      <Stack.Screen name="employers" />
      <Stack.Screen name="jobs" />
      <Stack.Screen name="applications" />
      <Stack.Screen name="work" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="audit-logs" />
      <Stack.Screen name="announcements" />
      <Stack.Screen name="jarvis" />
      <Stack.Screen name="analytics" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="admins" />
      <Stack.Screen name="account" />
      <Stack.Screen name="security" />
    </Stack>
  );
}
