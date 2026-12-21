import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { confirmAction } from '../../utils/confirm';
import { useAuth } from '../../context/AuthContext';
import { LANGUAGE_META, useLanguage, type Language } from '../../context/LanguageContext';
import { notificationService } from '../../services/notificationService';

export default function WorkerSettingsScreen() {
  const router = useRouter();
  const { token, worker, logout } = useAuth();
  const { language, enabledLanguages, setLanguage, L } = useLanguage();

  const [jobMatches, setJobMatches] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPrefs = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await notificationService.getPreferences(token);
      setJobMatches(Boolean(res.jobMatches));
    } catch {
      // Keep default
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  const toggleJobMatches = async (next: boolean) => {
    if (!token) return;
    setJobMatches(next);
    setSaving(true);
    try {
      const res = await notificationService.setPreferences(token, next);
      setJobMatches(Boolean(res.jobMatches));
    } catch (err) {
      setJobMatches(!next);
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not update preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    confirmAction(
      'Sign Out',
      'Are you sure you want to sign out?',
      async () => {
        await logout();
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      },
      'Sign Out',
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Worker Settings</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account</Text>
          <Text style={styles.meta}>Name: {worker?.name || 'Worker'}</Text>
          <Text style={styles.meta}>Phone: {worker?.phone || 'Not set'}</Text>
          <Text style={styles.meta}>
            Verification: {(worker?.verificationStatus || 'unverified').toUpperCase()}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{L('Language', 'भाषा', 'भाषा')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {enabledLanguages.map((code: Language) => (
              <Pressable
                key={code}
                onPress={() => setLanguage(code)}
                style={[
                  {
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: Radius.md,
                    borderWidth: 1,
                    borderColor: Colors.light.border,
                    backgroundColor: Colors.light.background,
                  },
                  language === code && {
                    borderColor: Colors.light.primary,
                    backgroundColor: Colors.light.primaryLight,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: language === code ? Colors.light.primary : Colors.light.text,
                  }}
                >
                  {LANGUAGE_META[code].label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {loading ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : (
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Job Match Alerts</Text>
                <Text style={styles.helper}>Receive alerts when new jobs match your skills.</Text>
              </View>
              <Switch
                value={jobMatches}
                disabled={saving}
                onValueChange={(v) => void toggleJobMatches(v)}
                trackColor={{ true: Colors.light.primary, false: Colors.light.border }}
              />
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Quick Links</Text>
          <Pressable style={styles.linkRow} onPress={() => router.push('/worker/verification')}>
            <Text style={styles.linkText}>Identity & Document Verification</Text>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
          <Pressable style={styles.linkRow} onPress={() => router.push('/worker/reports' as never)}>
            <Text style={styles.linkText}>Reports & Safety</Text>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
          <Pressable style={styles.linkRow} onPress={() => router.push('/worker/help' as never)}>
            <Text style={styles.linkText}>Help & Support</Text>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>

        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  meta: { fontSize: 14, color: Colors.light.textSecondary },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.light.text },
  helper: { fontSize: 12, color: Colors.light.textSecondary },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  linkText: { fontSize: 14, fontWeight: '600', color: Colors.light.text },
  arrow: { fontSize: 20, color: Colors.light.primary },
  logoutBtn: {
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.danger,
    alignItems: 'center',
    backgroundColor: Colors.light.surface,
  },
  logoutText: { color: Colors.light.danger, fontWeight: '700', fontSize: 15 },
});
