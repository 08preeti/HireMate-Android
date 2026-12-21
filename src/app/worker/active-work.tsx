import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { applicationService } from '../../services/applicationService';
import type { Application, ApplicationStatus } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

const ACTIVE_STATUSES = new Set([
  'confirmed',
  'on_the_way',
  'arrived',
  'in_progress',
  'completion_requested',
]);

export default function WorkerActiveWorkScreen() {
  const router = useRouter();
  const { token, worker } = useAuth();
  const { L } = useLanguage();

  const [work, setWork] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadWork = useCallback(async (isRefresh = false) => {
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
      setWork((Array.isArray(list) ? list : []).filter((a) => ACTIVE_STATUSES.has(a.status)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your active work.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone]);

  useEffect(() => {
    void loadWork();
  }, [loadWork]);

  const handleStatus = async (id: string, status: ApplicationStatus) => {
    if (!token) return;
    setBusyId(id);
    try {
      await applicationService.updateStatus(token, id, status);
      await loadWork(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestCompletion = async (id: string) => {
    if (!token) return;
    setBusyId(id);
    try {
      await applicationService.requestCompletion(token, id);
      Alert.alert('Requested', 'Completion request sent to employer for approval.');
      await loadWork(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not request completion.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadWork(true)} />}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← {L('Back', 'वापस', 'मागे')}</Text>
          </Pressable>
          <Text style={styles.title}>{L('Active Work', 'सक्रिय काम', 'सक्रिय कामे')}</Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadWork()}>
              <Text style={styles.primaryBtnText}>{L('Retry', 'पुनः प्रयास', 'पुन्हा प्रयत्न')}</Text>
            </Pressable>
          </View>
        ) : work.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyTitle}>{L('You have no active work right now.', 'अभी आपका कोई सक्रिय काम नहीं है।', 'सध्या तुमचे कोणतेही सक्रिय काम नाही.')}</Text>
            <Pressable style={styles.secondaryBtn} onPress={() => router.push('/worker/job-offers' as never)}>
              <Text style={styles.secondaryBtnText}>{L('View job offers', 'जॉब ऑफर देखें', 'जॉब ऑफर पहा')}</Text>
            </Pressable>
          </View>
        ) : (
          work.map((app) => (
            <View key={app._id} style={styles.card}>
              <Text style={styles.jobTitle}>{localized(app.job?.jobTitle) || app.job?.title || 'Job'}</Text>
              <Text style={styles.company}>{app.job?.companyName || 'Employer'}</Text>
              <Text style={styles.meta}>
                Status: {app.status.replace(/_/g, ' ').toUpperCase()} • {localized(app.job?.location)}
              </Text>

              <View style={styles.btnRow}>
                {app.status === 'confirmed' ? (
                  <Pressable
                    style={[styles.primaryBtn, { flex: 1 }]}
                    disabled={busyId === app._id}
                    onPress={() => void handleStatus(app._id, 'on_the_way')}
                  >
                    <Text style={styles.primaryBtnText}>{L('On the Way', 'रास्ते में', 'वाटेवर आहे')}</Text>
                  </Pressable>
                ) : null}
                {app.status === 'on_the_way' ? (
                  <Pressable
                    style={[styles.primaryBtn, { flex: 1 }]}
                    disabled={busyId === app._id}
                    onPress={() => void handleStatus(app._id, 'arrived')}
                  >
                    <Text style={styles.primaryBtnText}>{L('Mark Arrived', 'पहुँच गया', 'पोहोचलो')}</Text>
                  </Pressable>
                ) : null}
                {(app.status === 'arrived' || app.status === 'in_progress') ? (
                  <Pressable
                    style={[styles.primaryBtn, { flex: 1 }]}
                    disabled={busyId === app._id}
                    onPress={() => void handleRequestCompletion(app._id)}
                  >
                    <Text style={styles.primaryBtnText}>{L('Request Completion', 'काम पूरा हुआ', 'काम पूर्ण झाले')}</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => router.push(`/worker/navigate?applicationId=${app._id}` as never)}
                >
                  <Text style={styles.secondaryBtnText}>{L('Navigate', 'नेविगेट', 'मार्ग पहा')}</Text>
                </Pressable>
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
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  jobTitle: { fontSize: 17, fontWeight: '800', color: Colors.light.text },
  company: { fontSize: 14, fontWeight: '600', color: Colors.light.primary },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  primaryBtn: { backgroundColor: Colors.light.primary, paddingVertical: 11, paddingHorizontal: 12, borderRadius: Radius.md, alignItems: 'center' },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 12 },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.light.primary, paddingVertical: 11, paddingHorizontal: 14, borderRadius: Radius.md, alignItems: 'center' },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 12 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
