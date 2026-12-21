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
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import { jobService } from '../../../services/jobService';
import type { Job } from '../../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function EmployerJobDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const jobId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { token } = useAuth();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadJob = useCallback(async (isRefresh = false) => {
    if (!token || !jobId) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const res = await jobService.getMyJob(token, jobId);
      setJob(res.job ?? res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load job details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, jobId]);

  useEffect(() => {
    void loadJob();
  }, [loadJob]);

  const runAction = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      Alert.alert('Updated', `${label} succeeded.`);
      await loadJob(true);
    } catch (err) {
      Alert.alert('Action Failed', err instanceof Error ? err.message : `Could not ${label.toLowerCase()}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = () => {
    if (!token || !jobId) return;
    Alert.alert('Delete Job', 'Permanently delete this job posting?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await jobService.deleteJob(token, jobId);
            router.replace('/employer/my-jobs');
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Could not delete job.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadJob(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Job Details</Text>
          {job ? (
            <Pressable onPress={() => router.push(`/employer/my-jobs/${job._id}/edit` as never)}>
              <Text style={styles.editLink}>Edit</Text>
            </Pressable>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadJob()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : job ? (
          <>
            <View style={styles.card}>
              <Text style={styles.jobTitle}>{localized(job.jobTitle) || job.title || 'Job'}</Text>
              <Text style={styles.meta}>Location: {localized(job.location)}</Text>
              <Text style={styles.meta}>
                Salary: ₹{job.salary ?? 'N/A'} {job.salaryUnit ? `/ ${job.salaryUnit}` : ''}
              </Text>
              <Text style={styles.meta}>
                Vacancies: {job.filledPositions ?? 0} filled / {job.vacancies ?? 1} total
              </Text>
              <Text style={styles.meta}>
                Status: {(job.status || 'open').toUpperCase()} • Moderation:{' '}
                {(job.moderationStatus || 'pending').toUpperCase()}
              </Text>
              {job.moderationReason ? (
                <Text style={styles.errorText}>Moderation note: {job.moderationReason}</Text>
              ) : null}
              {localized(job.summary) || localized(job.description) ? (
                <Text style={styles.body}>
                  {localized(job.summary) || localized(job.description)}
                </Text>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Lifecycle Actions</Text>
              <View style={styles.btnGrid}>
                {job.status === 'open' ? (
                  <>
                    <Pressable
                      style={styles.secondaryBtn}
                      disabled={busy}
                      onPress={() => void runAction('Fill Job', () => jobService.fillJob(token!, job._id, false))}
                    >
                      <Text style={styles.secondaryBtnText}>Mark Filled</Text>
                    </Pressable>
                    <Pressable
                      style={styles.secondaryBtn}
                      disabled={busy}
                      onPress={() => void runAction('Close Job', () => jobService.closeJob(token!, job._id, false))}
                    >
                      <Text style={styles.secondaryBtnText}>Close Job</Text>
                    </Pressable>
                  </>
                ) : null}
                {(job.status === 'closed' || job.status === 'filled') ? (
                  <Pressable
                    style={styles.primaryBtn}
                    disabled={busy}
                    onPress={() => void runAction('Reopen Job', () => jobService.reopenJob(token!, job._id))}
                  >
                    <Text style={styles.primaryBtnText}>Reopen Job</Text>
                  </Pressable>
                ) : null}
                {job.status !== 'completed' ? (
                  <Pressable
                    style={styles.secondaryBtn}
                    disabled={busy}
                    onPress={() => void runAction('Complete Job', () => jobService.completeJob(token!, job._id))}
                  >
                    <Text style={styles.secondaryBtnText}>Mark Completed</Text>
                  </Pressable>
                ) : null}
                <Pressable style={styles.dangerBtn} disabled={busy} onPress={handleDelete}>
                  <Text style={styles.dangerBtnText}>Delete Job</Text>
                </Pressable>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text, flex: 1 },
  editLink: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 8,
  },
  jobTitle: { fontSize: 19, fontWeight: '800', color: Colors.light.text },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  body: { fontSize: 14, color: Colors.light.text, lineHeight: 20, marginTop: 4 },
  btnGrid: { gap: 10, marginTop: 4 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 14 },
  dangerBtn: {
    borderWidth: 1,
    borderColor: Colors.light.danger,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  dangerBtnText: { color: Colors.light.danger, fontWeight: '700', fontSize: 14 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
