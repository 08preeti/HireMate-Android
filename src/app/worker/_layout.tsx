import React from 'react';
import { Tabs } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function WorkerLayout() {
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
                options={{ title: 'Home', tabBarLabel: 'Home' }}
            />

            <Tabs.Screen
                name="jobs"
                options={{ title: 'Find Jobs', tabBarLabel: 'Find Jobs' }}
            />

            <Tabs.Screen
                name="my-jobs"
                options={{ title: 'My Jobs', tabBarLabel: 'My Jobs' }}
            />

            <Tabs.Screen
                name="notifications"
                options={{ title: 'Notifications', tabBarLabel: 'Alerts' }}
            />

            <Tabs.Screen
                name="profile"
                options={{ title: 'Profile', tabBarLabel: 'Profile' }}
            />

            <Tabs.Screen
                name="login"
                options={{ href: null }}
            />

            <Tabs.Screen
                name="verification"
                options={{ title: 'Verification', tabBarLabel: 'Verify' }}
            />
        </Tabs>
    );
}