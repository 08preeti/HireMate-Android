
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type EmployerJob = {
  _id: string;
  jobTitle?: string | { en?: string };
  location?: string | { en?: string };
  salary?: number | string;
  salaryUnit?: string;
  status: string;
  moderationStatus?: string;
  vacancies: number;
  filledPositions: number;
  availablePositions: number;
  applicationCount: number;
};

type JobsSummary = {
  totalJobs: number;
  activeJobs: number;
  filledJobs: number;
  closedJobs: number;
  completedJobs: number;
  totalApplications: number;
  pendingApplications: number;
  confirmedWorkers: number;
  availableVacancies: number;
};

type JobsResponse = {
  jobs: EmployerJob[];
  summary: JobsSummary;
};

function getText(value?: string | { en?: string }) {
  if (typeof value === 'string') return value;
  return value?.en || '';
}

function formatStatus(status?: string) {
  if (!status) return 'Unknown';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function EmployerMyJobs() {
  const router = useRouter();
  const { session } = useAuth();

  const [jobs, setJobs] = useState<EmployerJob[]>([]);
  const [summary, setSummary] = useState<JobsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async (showLoader = true) => {
    if (!session || session.role !== 'employer') {
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);
    setError('');

    try {
      const response = await api.get<JobsResponse>(
        '/jobs/mine',
        session.token,
      );

      setJobs(Array.isArray(response.jobs) ? response.jobs : []);
      setSummary(response.summary ?? null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your jobs.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading your jobs...</Text>
      </SafeAreaView>
    );
  }

  if (!session || session.role !== 'employer') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Employer login required</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/employer/login')}
        >
          <Text style={styles.primaryButtonText}>Employer Login</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadJobs(false);
            }}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HireMate</Text>
            <Text style={styles.muted}>Employer workspace</Text>
          </View>

          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/employer/dashboard')}
          >
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        <Text style={styles.title}>My Jobs</Text>
        <Text style={styles.description}>
          Manage and monitor the jobs posted by your account.
        </Text>

        {summary && (
          <View style={styles.statsGrid}>
            <Stat label="Total jobs" value={summary.totalJobs} />
            <Stat label="Active jobs" value={summary.activeJobs} />
            <Stat label="Applications" value={summary.totalApplications} />
            <Stat label="Pending" value={summary.pendingApplications} />
            <Stat label="Confirmed workers" value={summary.confirmedWorkers} />
            <Stat label="Open vacancies" value={summary.availableVacancies} />
          </View>
        )}

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadJobs()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Posted Jobs</Text>
          <Text style={styles.count}>{jobs.length} jobs</Text>
        </View>

        {jobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No jobs posted yet</Text>
            <Text style={styles.muted}>
              Your posted jobs will appear here.
            </Text>
          </View>
        ) : (
          jobs.map((job) => {
            const title = getText(job.jobTitle) || 'Untitled job';
            const location = getText(job.location) || 'Location not provided';

            return (
              <View key={job._id} style={styles.jobCard}>
                <View style={styles.jobTop}>
                  <View style={styles.jobTitleContainer}>
                    <Text style={styles.jobTitle}>{title}</Text>
                    <Text style={styles.location}>{location}</Text>
                  </View>

                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>
                      {formatStatus(job.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.jobStats}>
                  <JobMetric
                    label="Applications"
                    value={job.applicationCount ?? 0}
                  />
                  <JobMetric
                    label="Workers needed"
                    value={job.vacancies ?? 0}
                  />
                  <JobMetric
                    label="Filled"
                    value={job.filledPositions ?? 0}
                  />
                  <JobMetric
                    label="Available"
                    value={job.availablePositions ?? 0}
                  />
                </View>

                <View style={styles.bottomRow}>
                  <Text style={styles.salary}>
                    {job.salary !== undefined
                      ? `₹${Number(job.salary).toLocaleString('en-IN')}${job.salaryUnit ? ` / ${job.salaryUnit}` : ''}`
                      : 'Pay not specified'}
                  </Text>

                  {job.moderationStatus &&
                    job.moderationStatus !== 'approved' && (
                      <Text style={styles.moderation}>
                        Review: {formatStatus(job.moderationStatus)}
                      </Text>
                    )}
                </View>
              </View>
            );
          })
        )}

        <Pressable
          style={styles.refreshButton}
          onPress={() => {
            setRefreshing(true);
            void loadJobs(false);
          }}
        >
          <Text style={styles.primaryButtonText}>Refresh Jobs</Text>
        </Pressable>

        <Text style={styles.footer}>HireMate · Employer workspace</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value ?? 0}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function JobMetric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 18,
    paddingBottom: 35,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  brand: {
    color: Colors.light.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  backButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.surface,
  },
  backText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 25,
  },
  statCard: {
    width: '31%',
    flexGrow: 1,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: 13,
  },
  statValue: {
    color: Colors.light.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 18,
    fontWeight: '800',
  },
  count: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  jobCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 13,
  },
  jobTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  jobTitleContainer: {
    flex: 1,
  },
  jobTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '800',
  },
  location: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },
  statusBadge: {
    backgroundColor: Colors.light.primaryLight,
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 14,
  },
  jobStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metric: {
    width: '22%',
    flexGrow: 1,
  },
  metricValue: {
    color: Colors.light.text,
    fontSize: 17,
    fontWeight: '800',
  },
  metricLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 15,
  },
  salary: {
    color: Colors.light.success,
    fontSize: 13,
    fontWeight: '800',
  },
  moderation: {
    color: Colors.light.warning,
    fontSize: 11,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: 20,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 7,
  },
  errorCard: {
    backgroundColor: Colors.light.dangerLight,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 18,
  },
  errorText: {
    color: Colors.light.danger,
    fontSize: 13,
  },
  retryText: {
    color: Colors.light.primary,
    fontWeight: '700',
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  primaryButtonText: {
    color: Colors.light.white,
    fontWeight: '700',
  },
  refreshButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 24,
  },
});
