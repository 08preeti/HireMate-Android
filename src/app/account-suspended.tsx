import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import {
  APPEAL_MAX_CHARS,
  APPEAL_MIN_CHARS,
  appealService,
  type AppealState,
} from '../services/appealService';

export default function AccountSuspendedScreen() {
  const router = useRouter();
  const { token, authenticated, suspended, suspendedMessage, logout, refresh } = useAuth();

  const [state, setState] = useState<AppealState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAppeal = useCallback(async (isRefresh = false) => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const res = await appealService.getMyAppeal(token);
      setState(res);
      if (!res.suspended) {
        await refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load account status.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, refresh]);

  useEffect(() => {
    if (!authenticated) {
      router.replace('/');
      return;
    }
    if (!suspended && state && !state.suspended) {
      router.replace('/');
      return;
    }
    void loadAppeal();
  }, [authenticated, suspended, state, router, loadAppeal]);

  const handleSubmit = async () => {
    if (!token) return;
    const trimmed = message.trim();
    if (trimmed.length < APPEAL_MIN_CHARS) {
      Alert.alert(
        'Too short',
        `Please explain your appeal in at least ${APPEAL_MIN_CHARS} characters.`,
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await appealService.submitAppeal(token, trimmed, {
        kind: 'account_suspension',
      });
      Alert.alert('Appeal Submitted', res.message || 'Your appeal has been submitted.');
      setMessage('');
      await loadAppeal();
    } catch (err) {
      Alert.alert(
        'Submission Failed',
        err instanceof Error ? err.message : 'Could not submit your appeal.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadAppeal(true)} />
        }
      >
        <View style={styles.banner}>
          <Text style={styles.badge}>ACCOUNT SUSPENDED</Text>
          <Text style={styles.title}>Your account is currently suspended</Text>
          <Text style={styles.subtitle}>
            {suspendedMessage ||
              'Access to jobs, applications, and messaging is paused while your account is suspended.'}
          </Text>
          {state?.suspendedAt ? (
            <Text style={styles.meta}>
              Suspended on {new Date(state.suspendedAt).toLocaleString()}
            </Text>
          ) : null}
          {state?.suspendedUntil ? (
            <Text style={styles.meta}>
              Suspended until {new Date(state.suspendedUntil).toLocaleString()}
            </Text>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.secondaryBtn} onPress={() => void loadAppeal()}>
              <Text style={styles.secondaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {state?.appeal ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Latest Appeal</Text>
                <View style={styles.row}>
                  <Text style={styles.label}>Reference:</Text>
                  <Text style={styles.value}>{state.appeal.reference}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Status:</Text>
                  <Text style={styles.statusValue}>{state.appeal.status.replace(/_/g, ' ').toUpperCase()}</Text>
                </View>
                <Text style={styles.appealBody}>{state.appeal.message}</Text>
                {state.appeal.decisionNote ? (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteLabel}>Admin Decision Note:</Text>
                    <Text style={styles.noteText}>{state.appeal.decisionNote}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {state?.canAppeal ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Submit an Appeal</Text>
                <Text style={styles.helper}>
                  Explain clearly why your account should be reinstated ({APPEAL_MIN_CHARS}–{APPEAL_MAX_CHARS} characters).
                </Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  numberOfLines={5}
                  maxLength={APPEAL_MAX_CHARS}
                  placeholder="Write your appeal details here..."
                  placeholderTextColor={Colors.light.textMuted}
                  value={message}
                  onChangeText={setMessage}
                  textAlignVertical="top"
                />
                <Text style={styles.counter}>
                  {message.trim().length} / {APPEAL_MAX_CHARS}
                </Text>
                <Pressable
                  style={[styles.primaryBtn, submitting && styles.disabled]}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  <Text style={styles.primaryBtnText}>
                    {submitting ? 'Submitting...' : 'Submit Appeal'}
                  </Text>
                </Pressable>
              </View>
            ) : state?.reason === 'pending' ? (
              <View style={styles.card}>
                <Text style={styles.helper}>
                  Your appeal is currently under review by the administration team.
                </Text>
              </View>
            ) : state?.reason === 'cooldown' && state.retryAt ? (
              <View style={styles.card}>
                <Text style={styles.helper}>
                  You can submit another appeal after {new Date(state.retryAt).toLocaleString()}.
                </Text>
              </View>
            ) : null}
          </>
        )}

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
  center: { padding: Spacing.seven, alignItems: 'center' },
  banner: {
    backgroundColor: Colors.light.dangerLight,
    borderColor: Colors.light.danger,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.four,
    gap: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.light.danger,
    color: Colors.light.white,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  subtitle: { fontSize: 14, color: Colors.light.textSecondary, lineHeight: 20 },
  meta: { fontSize: 12, color: Colors.light.textMuted },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, color: Colors.light.textSecondary },
  value: { fontSize: 13, fontWeight: '700', color: Colors.light.text },
  statusValue: { fontSize: 12, fontWeight: '700', color: Colors.light.primary },
  appealBody: { fontSize: 14, color: Colors.light.text, lineHeight: 20 },
  noteBox: {
    backgroundColor: Colors.light.surfaceSecondary,
    padding: Spacing.three,
    borderRadius: Radius.md,
    gap: 4,
  },
  noteLabel: { fontSize: 12, fontWeight: '700', color: Colors.light.textSecondary },
  noteText: { fontSize: 13, color: Colors.light.text },
  helper: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: Spacing.three,
    minHeight: 120,
    fontSize: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  counter: { fontSize: 12, color: Colors.light.textMuted, textAlign: 'right' },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
  logoutBtn: {
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    backgroundColor: Colors.light.surface,
  },
  logoutText: { color: Colors.light.danger, fontWeight: '700', fontSize: 14 },
});
