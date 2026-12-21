import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { jobService } from '../../services/jobService';
import type { Job } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function PublicJobDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const jobId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { token, role } = useAuth();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJob = useCallback(async () => {
    if (!jobId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await jobService.getJob(jobId, token);
      setJob(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load job.');
    } finally {
      setLoading(false);
    }
  }, [jobId, token]);

  useEffect(() => {
    void loadJob();
  }, [loadJob]);

  const handleApplyPress = () => {
    if (role === 'worker') {
      router.push(`/worker/jobs/${jobId}` as never);
    } else {
      router.push('/worker/login');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>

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
          <View style={styles.card}>
            <Text style={styles.jobTitle}>{localized(job.jobTitle) || job.title || 'Job'}</Text>
            <Text style={styles.company}>{job.companyName || 'Employer'}</Text>
            <Text style={styles.meta}>Location: {localized(job.location) || 'Not specified'}</Text>
            <Text style={styles.meta}>
              Salary: ₹{job.salary ?? 'N/A'} {job.salaryUnit ? `/ ${job.salaryUnit}` : ''}
            </Text>
            <Text style={styles.meta}>Skills: {localized(job.skills) || 'Not specified'}</Text>
            {localized(job.summary) || localized(job.description) ? (
              <Text style={styles.body}>
                {localized(job.summary) || localized(job.description)}
              </Text>
            ) : null}

            <Pressable style={styles.primaryBtn} onPress={handleApplyPress}>
              <Text style={styles.primaryBtnText}>
                {role === 'worker' ? 'Open in Worker Portal to Apply' : 'Sign in as Worker to Apply'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 8,
  },
  jobTitle: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  company: { fontSize: 15, fontWeight: '600', color: Colors.light.primary },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  body: { fontSize: 14, color: Colors.light.text, lineHeight: 20, marginTop: 6 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 14 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
