import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '../context/AuthContext';
import { AdminAuthProvider } from '../context/AdminAuthContext';
import { PlatformSettingsProvider } from '../context/PlatformSettingsContext';
import { LanguageProvider } from '../context/LanguageContext';
import { AssistantProvider } from '../context/AssistantContext';
import { HireMateAssistant } from '../components/assistant/HireMateAssistant';

export default function RootLayout() {
  return (
    <PlatformSettingsProvider>
      <LanguageProvider>
        <AuthProvider>
          <AdminAuthProvider>
            <AssistantProvider>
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

              <HireMateAssistant />
            </AssistantProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </LanguageProvider>
    </PlatformSettingsProvider>
  );
}
