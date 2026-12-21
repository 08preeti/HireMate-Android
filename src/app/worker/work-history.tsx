import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';
import type { Application } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function WorkerWorkHistoryScreen() {
  const router = useRouter();
  const { token, worker } = useAuth();
  const { L } = useLanguage();

  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [records, setRecords] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async (isRefresh = false) => {
    if (!token || !worker?.phone) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const list = await api.get<Application[]>(
        `/workers/my-jobs/${encodeURIComponent(worker.phone)}`,
        token,
      );
      const history = (Array.isArray(list) ? list : []).filter(
        (a) => a.status === 'completed' || a.status === 'cancelled',
      );
      setRecords(history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load work history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const visible = records.filter((a) =>
    filter === 'all' ? true : filter === 'completed' ? a.status === 'completed' : a.status === 'cancelled',
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadHistory(true)} />}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← {L('Back', 'वापस', 'मागे')}</Text>
          </Pressable>
          <Text style={styles.title}>{L('Work History', 'कार्य इतिहास', 'कामाचा इतिहास')}</Text>
        </View>

        <View style={styles.tabs}>
          {(['all', 'completed', 'cancelled'] as const).map((f) => (
            <Pressable
              key={f}
              style={[styles.tabBtn, filter === f && styles.tabBtnActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.tabText, filter === f && styles.tabTextActive]}>
                {f === 'all' ? L('All', 'सभी', 'सर्व') : f === 'completed' ? L('Completed', 'पूर्ण', 'पूर्ण') : L('Cancelled', 'रद्द', 'रद्द')}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadHistory()}>
              <Text style={styles.primaryBtnText}>{L('Retry', 'पुनः प्रयास', 'पुन्हा प्रयत्न')}</Text>
            </Pressable>
          </View>
        ) : visible.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.meta}>{L('No completed or cancelled jobs yet.', 'अभी तक कोई काम पूरा या रद्द नहीं हुआ।', 'अजून कोणतेही काम पूर्ण किंवा रद्द झालेले नाही.')}</Text>
          </View>
        ) : (
          visible.map((a) => (
            <View key={a._id} style={styles.card}>
              <Text style={styles.jobTitle}>{localized(a.job?.jobTitle) || a.job?.title || 'Job'}</Text>
              <Text style={styles.company}>{a.job?.companyName || 'Employer'}</Text>
              <Text style={styles.meta}>
                Status: {a.status.toUpperCase()} • ₹{a.job?.salary ?? 'N/A'}
              </Text>
              {a.rating ? (
                <Text style={styles.rating}>
                  Rating: {a.rating} / 5 {a.review ? `— "${a.review}"` : ''}
                </Text>
              ) : null}
              {a.cancellationReason ? (
                <Text style={styles.meta}>Reason: {a.cancellationReason}</Text>
              ) : null}
              <Pressable onPress={() => router.push(`/worker/my-jobs/${a._id}` as never)}>
                <Text style={styles.link}>{L('View details →', 'विवरण देखें →', 'तपशील पहा →')}</Text>
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.three },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 21, fontWeight: '800', color: Colors.light.text },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: Colors.light.text },
  tabTextActive: { color: Colors.light.white },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 6,
  },
  jobTitle: { fontSize: 16, fontWeight: '800', color: Colors.light.text },
  company: { fontSize: 13, fontWeight: '600', color: Colors.light.primary },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  rating: { fontSize: 13, fontWeight: '700', color: Colors.light.success },
  link: { fontSize: 13, fontWeight: '700', color: Colors.light.primary, marginTop: 4 },
  primaryBtn: { backgroundColor: Colors.light.primary, paddingVertical: 11, borderRadius: Radius.md, alignItems: 'center' },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 13 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
