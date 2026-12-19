
import React from 'react';
import { Stack } from 'expo-router';

export default function AdminLayout() {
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
    </Stack>
  );
}
