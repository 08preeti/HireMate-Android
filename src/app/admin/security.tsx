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

import { Colors, Radius, Spacing } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

export default function AdminSecurityScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<
    { id: string; current: boolean; ip: string; userAgent: string; lastSeenAt: string }[]
  >([]);
  const [activity, setActivity] = useState<
    { id: string; event: string; ip: string; createdAt: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [newCodes, setNewCodes] = useState<string[]>([]);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [sessRes, actRes] = await Promise.all([
        adminAuth.listSessions(),
        adminAuth.listActivity(),
      ]);
      setSessions(sessRes.sessions || []);
      setActivity(actRes.activity || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load security data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRevokeOthers = async () => {
    try {
      const res = await adminAuth.revokeOtherSessions();
      Alert.alert('Done', `Revoked ${res.revokedCount} other session(s).`);
      await loadData(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not revoke sessions.');
    }
  };

  const handleRevokeOne = async (id: string) => {
    try {
      await adminAuth.revokeSession(id);
      await loadData(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not revoke session.');
    }
  };

  const handleRegenerateCodes = async () => {
    if (!totpCode.trim()) {
      Alert.alert('Code Required', 'Enter your current authenticator code.');
      return;
    }
    try {
      const res = await adminAuth.regenerateRecoveryCodes(totpCode.trim());
      setNewCodes(res.recoveryCodes || []);
      setTotpCode('');
      Alert.alert('Recovery Codes Regenerated', 'Save these new codes securely.');
    } catch (err) {
      Alert.alert('Failed', err instanceof Error ? err.message : 'Could not regenerate codes.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadData(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Admin Security</Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadData()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Active Sessions ({sessions.length})</Text>
                {sessions.length > 1 ? (
                  <Pressable onPress={() => void handleRevokeOthers()}>
                    <Text style={styles.dangerLink}>Revoke others</Text>
                  </Pressable>
                ) : null}
              </View>
              {sessions.map((s) => (
                <View key={s.id} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>
                      {s.current ? 'Current Session' : 'Session'} • {s.ip || 'Unknown IP'}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {s.userAgent || 'Device'}
                    </Text>
                    <Text style={styles.meta}>
                      Last active: {new Date(s.lastSeenAt).toLocaleString()}
                    </Text>
                  </View>
                  {!s.current ? (
                    <Pressable onPress={() => void handleRevokeOne(s.id)}>
                      <Text style={styles.dangerLink}>Revoke</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>MFA Recovery Codes</Text>
              <Text style={styles.meta}>
                Regenerating recovery codes invalidates all previous unused codes.
              </Text>
              <TextInput
                style={styles.input}
                value={totpCode}
                onChangeText={setTotpCode}
                keyboardType="numeric"
                placeholder="Enter 6-digit authenticator code"
                placeholderTextColor={Colors.light.textMuted}
              />
              <Pressable style={styles.primaryBtn} onPress={() => void handleRegenerateCodes()}>
                <Text style={styles.primaryBtnText}>Regenerate Recovery Codes</Text>
              </Pressable>
              {newCodes.length > 0 ? (
                <View style={styles.codesBox}>
                  {newCodes.map((c) => (
                    <Text key={c} style={styles.codeItem}>
                      {c}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Recent Login Activity</Text>
              {activity.length === 0 ? (
                <Text style={styles.meta}>No recent login activity.</Text>
              ) : (
                activity.slice(0, 15).map((a) => (
                  <View key={a.id} style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{a.event.replace(/_/g, ' ').toUpperCase()}</Text>
                      <Text style={styles.meta}>
                        {a.ip || 'Unknown IP'} • {new Date(a.createdAt).toLocaleString()}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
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
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    gap: 8,
  },
  itemTitle: { fontSize: 13, fontWeight: '700', color: Colors.light.text },
  meta: { fontSize: 12, color: Colors.light.textSecondary },
  dangerLink: { fontSize: 12, fontWeight: '700', color: Colors.light.danger },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.light.text,
  },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 14 },
  codesBox: {
    backgroundColor: Colors.light.surfaceSecondary,
    padding: Spacing.three,
    borderRadius: Radius.md,
    gap: 4,
  },
  codeItem: { fontFamily: 'monospace', fontSize: 13, color: Colors.light.text },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
