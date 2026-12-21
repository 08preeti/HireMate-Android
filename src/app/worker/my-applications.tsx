import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { confirmAction } from '../../utils/confirm';
import type { Application } from '../../types';

type TabKey = 'pending' | 'offers' | 'confirmed' | 'declined' | 'withdrawn';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

function groupOf(app: Application): TabKey | 'completed' {
  const s = app.status;
  if (s === 'completed') return 'completed';
  if (s === 'accepted' || s === 'offered') return 'offers';
  if (['confirmed', 'on_the_way', 'arrived', 'in_progress', 'completion_requested'].includes(s)) return 'confirmed';
  if (s === 'declined' || (s as string) === 'rejected') return 'declined';
  if (s === 'withdrawn' || s === 'cancelled') return 'withdrawn';
  return 'pending';
}

export default function WorkerMyApplicationsScreen() {
  const router = useRouter();
  const { token, worker } = useAuth();
  const { L } = useLanguage();

  const [apps, setApps] = useState<Application[]>([]);
  const [tab, setTab] = useState<TabKey>('pending');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadApps = useCallback(async (isRefresh = false) => {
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
      setApps(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your applications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { pending: 0, offers: 0, confirmed: 0, declined: 0, withdrawn: 0 };
    apps.forEach((a) => {
      const g = groupOf(a);
      if (g !== 'completed') c[g] += 1;
    });
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => groupOf(a) === tab)
      .filter((a) => !q || localized(a.job?.jobTitle).toLowerCase().includes(q) || (a.job?.companyName || '').toLowerCase().includes(q));
  }, [apps, tab, query]);

  const handleWithdraw = (id: string) => {
    if (!token) return;
    confirmAction(
      L('Withdraw Application?', 'आवेदन वापस लें?', 'अर्ज मागे घ्यायचा?'),
      L('Are you sure you want to withdraw this application?', 'क्या आप यह आवेदन वापस लेना चाहते हैं?', 'तुम्हाला हा अर्ज मागे घ्यायचा आहे का?'),
      async () => {
        try {
          await applicationService.withdraw(token, id, 'Withdrawn by worker');
          Alert.alert('Withdrawn', 'Your application has been withdrawn.');
          await loadApps(true);
        } catch (err) {
          Alert.alert('Error', err instanceof Error ? err.message : 'Could not withdraw.');
        }
      },
    );
  };

  const tabLabels: { key: TabKey; label: string }[] = [
    { key: 'pending', label: `${L('Pending', 'लंबित', 'प्रलंबित')} (${counts.pending})` },
    { key: 'offers', label: `${L('Offers', 'ऑफर', 'ऑफर')} (${counts.offers})` },
    { key: 'confirmed', label: `${L('Confirmed', 'पक्का', 'निश्चित')} (${counts.confirmed})` },
    { key: 'declined', label: `${L('Declined', 'अस्वीकृत', 'नाकारलेले')} (${counts.declined})` },
    { key: 'withdrawn', label: `${L('Withdrawn', 'वापस', 'मागे घेतलेले')} (${counts.withdrawn})` },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadApps(true)} />}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← {L('Back', 'वापस', 'मागे')}</Text>
          </Pressable>
          <Text style={styles.title}>{L('My Applications', 'मेरे आवेदन', 'माझे अर्ज')}</Text>
        </View>

        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder={L('Search by job or employer', 'काम या नियोक्ता खोजें', 'काम किंवा मालक शोधा')}
          placeholderTextColor={Colors.light.textMuted}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {tabLabels.map((t) => (
            <Pressable
              key={t.key}
              style={[styles.tabChip, tab === t.key && styles.tabChipActive]}
              onPress={() => setTab(t.key)}
            >
              <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadApps()}>
              <Text style={styles.primaryBtnText}>{L('Retry', 'पुनः प्रयास', 'पुन्हा प्रयत्न')}</Text>
            </Pressable>
          </View>
        ) : visible.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.meta}>{L('Nothing here yet.', 'यहाँ अभी कुछ नहीं है।', 'येथे अजून काही नाही.')}</Text>
          </View>
        ) : (
          visible.map((app) => (
            <View key={app._id} style={styles.card}>
              <Text style={styles.jobTitle}>{localized(app.job?.jobTitle) || app.job?.title || 'Job'}</Text>
              <Text style={styles.company}>{app.job?.companyName || 'Employer'}</Text>
              <Text style={styles.meta}>
                Status: {app.status.replace(/_/g, ' ').toUpperCase()} • {localized(app.job?.location)}
              </Text>
              <View style={styles.rowGap}>
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => router.push(`/worker/my-jobs/${app._id}` as never)}
                >
                  <Text style={styles.secondaryBtnText}>{L('View details', 'विवरण देखें', 'तपशील पहा')}</Text>
                </Pressable>
                {app.status === 'pending' ? (
                  <Pressable style={styles.dangerBtn} onPress={() => handleWithdraw(app._id)}>
                    <Text style={styles.dangerBtnText}>{L('Withdraw', 'वापस लें', 'मागे घ्या')}</Text>
                  </Pressable>
                ) : null}
              </View>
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
  search: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.light.surface,
    fontSize: 14,
    color: Colors.light.text,
  },
  tabsRow: { gap: 8 },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  tabChipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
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
  rowGap: { flexDirection: 'row', gap: 10, marginTop: 6 },
  primaryBtn: { backgroundColor: Colors.light.primary, paddingVertical: 11, borderRadius: Radius.md, alignItems: 'center' },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 13 },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.light.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.md },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 12 },
  dangerBtn: { borderWidth: 1, borderColor: Colors.light.danger, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.md },
  dangerBtnText: { color: Colors.light.danger, fontWeight: '700', fontSize: 12 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
