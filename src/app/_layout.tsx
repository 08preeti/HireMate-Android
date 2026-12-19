
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '../context/AuthContext';
import { AdminAuthProvider } from '../context/AdminAuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <AdminAuthProvider>
        <StatusBar style="dark" />

        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: {
              backgroundColor: '#F9FAFB',
            },
          }}
        />
      </AdminAuthProvider>
    </AuthProvider>
  );
}
