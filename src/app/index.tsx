
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';

import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import { usePlatformSettings } from '../context/PlatformSettingsContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const { status, role, suspended } = useAuth();
  const { admin } = useAdminAuth();
  const { maintenance } = usePlatformSettings();

  useEffect(() => {
    if (status === 'loading') return;
    if (admin) {
      router.replace('/admin/dashboard');
      return;
    }
    if (status === 'authenticated') {
      if (suspended) {
        router.replace('/account-suspended' as never);
        return;
      }
      if (role === 'worker') {
        router.replace('/worker/dashboard');
      } else if (role === 'employer') {
        router.replace('/employer/dashboard');
      }
    }
  }, [status, role, suspended, admin, router]);

  if (status === 'loading') {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.content}>
        {maintenance.enabled ? (
          <View style={styles.maintenanceBanner}>
            <Text style={styles.maintenanceTitle}>Platform Maintenance</Text>
            <Text style={styles.maintenanceText}>
              {maintenance.message || 'HireMate is currently undergoing scheduled maintenance.'}
            </Text>
          </View>
        ) : null}
        <View style={styles.brand}>
          <Text style={styles.brandText}>
            Hire<Text style={styles.brandAccent}>Mate</Text>
          </Text>

          <Text style={styles.tagline}>
            Find opportunities. Build your future.
          </Text>
        </View>

        <View style={styles.heading}>
          <Text style={styles.title}>
            Welcome to HireMate
          </Text>

          <Text style={styles.subtitle}>
            How would you like to use HireMate?
          </Text>
        </View>

        <View style={styles.options}>
          <Pressable
            style={({ pressed }) => [
              styles.option,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/worker/login')}
          >
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>👷</Text>
            </View>

            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>
                I'm a Worker
              </Text>

              <Text style={styles.optionDescription}>
                Find jobs, apply for opportunities and
                manage your work profile.
              </Text>
            </View>

            <Text style={styles.arrow}>›</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.option,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/employer/login')}
          >
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>🏢</Text>
            </View>

            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>
                I'm an Employer
              </Text>

              <Text style={styles.optionDescription}>
                Post jobs, find suitable workers and
                manage applications.
              </Text>
            </View>

            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <View style={{ flexDirection: 'row', gap: 18, marginBottom: 6 }}>
            <Pressable onPress={() => router.push('/jobs' as never)}>
              <Text style={styles.adminLink}>Browse Jobs</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/onboarding' as never)}>
              <Text style={styles.adminLink}>How It Works</Text>
            </Pressable>
          </View>

          <Text style={styles.footerText}>
            Looking for administrator access?
          </Text>

          <Pressable
            onPress={() => router.push('/admin/login')}
          >
            <Text style={styles.adminLink}>
              Admin Login
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 65,
    paddingBottom: 30,
    justifyContent: 'space-between',
  },
  brand: {
    alignItems: 'center',
  },
  brandText: {
    fontSize: 34,
    fontWeight: '800',
    color: Colors.light.primaryDark,
    letterSpacing: -1.5,
  },
  brandAccent: {
    color: Colors.light.primary,
  },
  tagline: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 5,
  },
  heading: {
    marginTop: 55,
    marginBottom: 24,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: Colors.light.text,
    marginBottom: 9,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    lineHeight: 22,
  },
  options: {
    gap: 16,
    marginTop: 10,
  },
  option: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 125,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.light.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 27,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 6,
  },
  optionDescription: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    lineHeight: 18,
  },
  arrow: {
    fontSize: 30,
    color: Colors.light.primary,
  },
  footer: {
    alignItems: 'center',
    marginTop: 35,
    gap: 8,
  },
  footerText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  adminLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  maintenanceBanner: {
    backgroundColor: Colors.light.warningLight,
    borderWidth: 1,
    borderColor: Colors.light.warning,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  maintenanceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.light.text,
  },
  maintenanceText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
});
