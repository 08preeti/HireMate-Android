
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';

import { Colors } from '../constants/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const colors = Colors.light;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.content}>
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
});
