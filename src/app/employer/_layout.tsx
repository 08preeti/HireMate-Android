
import React from 'react';
import { Tabs } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function EmployerLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.light.primary,
        tabBarInactiveTintColor: Colors.light.textMuted,
        tabBarStyle: {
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
        options={{ title: 'Dashboard', tabBarLabel: 'Home' }}
      />

      <Tabs.Screen
        name="applications"
        options={{ title: 'Applications', tabBarLabel: 'Applications' }}
      />

      <Tabs.Screen
        name="my-jobs"
        options={{ title: 'My Jobs', tabBarLabel: 'My Jobs' }}
      />

      <Tabs.Screen
        name="post-job"
        options={{ title: 'Post Job', tabBarLabel: 'Post Job' }}
      />

      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarLabel: 'Profile' }}
      />

      <Tabs.Screen
        name="workers"
        options={{
          href: null,
          title: 'Workers',
        }}
      />
    </Tabs>
  );
}
