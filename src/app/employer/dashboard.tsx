
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { confirmAction } from '../../utils/confirm';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type EmployerJob = {
  _id: string;
  jobTitle?: string | { en?: string };
  location?: string | { en?: string };
  salary?: number | string;
  salaryUnit?: string;
  status: string;
  applicationCount: number;
  vacancies: number;
  filledPositions: number;
  availablePositions: number;
  moderationStatus?: string;
  moderationReason?: string;
  stats?: {
    pending?: number;
    confirmed?: number;
    completed?: number;
  };
};

type EmployerJobsSummary = {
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

type EmployerJobsResponse = {
  jobs: EmployerJob[];
  summary: EmployerJobsSummary;
};

function displayText(value?: string | { en?: string }): string {
  if (!value) return '';
  return typeof value === 'string' ? value : value.en ?? '';
}

function formatStatus(status?: string): string {
  if (!status) return 'Unknown';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatSalary(job: EmployerJob): string {
  if (job.salary === undefined || job.salary === null || job.salary === '') {
    return 'Salary not specified';
  }

  return `₹${job.salary}${job.salaryUnit ? ` / ${job.salaryUnit}` : ''}`;
}

export default function EmployerDashboard() {
  const router = useRouter();
  const { session, logout } = useAuth();

  const employer =
    session?.role === 'employer' ? session.user : null;

  const [jobs, setJobs] = useState<EmployerJob[]>([]);
  const [summary, setSummary] = useState<EmployerJobsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (showLoader = true) => {
    if (!employer || !session || session.role !== 'employer') {
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);
    setError('');

    try {
      const response = await api.get<EmployerJobsResponse>(
        '/jobs/mine',
        session.token,
      );

      setJobs(Array.isArray(response.jobs) ? response.jobs : []);
      setSummary(response.summary ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your employer dashboard.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employer, session]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleLogout = () => {
    confirmAction(
      'Log out',
      'Are you sure you want to log out of HireMate?',
      async () => {
        await logout();
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      },
      'Log out',
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading employer dashboard...</Text>
      </SafeAreaView>
    );
  }

  if (!employer) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.emptyTitle}>Employer session not found</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/employer/login')}
        >
          <Text style={styles.primaryButtonText}>Go to Employer Login</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadDashboard(false);
            }}
            tintColor={Colors.light.primary}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HireMate</Text>
            <Text style={styles.headerSubtitle}>Employer Dashboard</Text>
          </View>

          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        <View style={styles.welcomeSection}>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.employerName}>
            {employer.companyName || 'Employer'}
          </Text>
          <Text style={styles.subtitle}>
            Manage your job postings and monitor applications.
          </Text>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadDashboard()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Hiring overview</Text>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{summary?.totalJobs ?? jobs.length}</Text>
            <Text style={styles.statLabel}>Total jobs</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{summary?.activeJobs ?? 0}</Text>
            <Text style={styles.statLabel}>Active jobs</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{summary?.totalApplications ?? 0}</Text>
            <Text style={styles.statLabel}>Applications</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{summary?.pendingApplications ?? 0}</Text>
            <Text style={styles.statLabel}>Pending review</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{summary?.confirmedWorkers ?? 0}</Text>
            <Text style={styles.statLabel}>Confirmed workers</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{summary?.availableVacancies ?? 0}</Text>
            <Text style={styles.statLabel}>Open vacancies</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your job postings</Text>
          <Text style={styles.countText}>{jobs.length} jobs</Text>
        </View>

        {jobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No job postings yet</Text>
            <Text style={styles.emptyDescription}>
              Your published job postings will appear here.
            </Text>
          </View>
        ) : (
          jobs.map((job) => (
            <View key={job._id} style={styles.jobCard}>
              <View style={styles.jobHeading}>
                <Text style={styles.jobTitle}>
                  {displayText(job.jobTitle) || 'Untitled job'}
                </Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>
                    {formatStatus(job.status)}
                  </Text>
                </View>
              </View>

              <Text style={styles.jobLocation}>
                {displayText(job.location) || 'Location not specified'}
              </Text>

              <Text style={styles.jobSalary}>{formatSalary(job)}</Text>

              <View style={styles.jobStats}>
                <View style={styles.jobStat}>
                  <Text style={styles.jobStatNumber}>
                    {job.applicationCount ?? 0}
                  </Text>
                  <Text style={styles.jobStatLabel}>Applications</Text>
                </View>

                <View style={styles.jobStat}>
                  <Text style={styles.jobStatNumber}>
                    {job.filledPositions ?? 0}
                  </Text>
                  <Text style={styles.jobStatLabel}>Filled</Text>
                </View>

                <View style={styles.jobStat}>
                  <Text style={styles.jobStatNumber}>
                    {job.availablePositions ?? 0}
                  </Text>
                  <Text style={styles.jobStatLabel}>Available</Text>
                </View>
              </View>

              {job.moderationStatus &&
              job.moderationStatus !== 'approved' ? (
                <View style={styles.moderationNotice}>
                  <Text style={styles.moderationText}>
                    Review status: {formatStatus(job.moderationStatus)}
                  </Text>
                  {job.moderationReason ? (
                    <Text style={styles.moderationReason}>
                      {job.moderationReason}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Employer Tools</Text>
        <View style={styles.statsGrid}>
          <Pressable style={styles.statCard} onPress={() => router.push('/employer/work' as never)}>
            <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Work & Tracking</Text>
            <Text style={styles.statLabel}>Active, completed & GPS</Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => router.push('/employer/workers')}>
            <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Browse Workers</Text>
            <Text style={styles.statLabel}>Find verified workers</Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => router.push('/employer/verification' as never)}>
            <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Verification</Text>
            <Text style={styles.statLabel}>Upload business docs</Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => router.push('/employer/notifications' as never)}>
            <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Notifications</Text>
            <Text style={styles.statLabel}>Alerts & updates</Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => router.push('/employer/reports' as never)}>
            <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Reports & Safety</Text>
            <Text style={styles.statLabel}>File or track reports</Text>
          </Pressable>
        </View>

        <Pressable
          style={styles.refreshButton}
          onPress={() => {
            setRefreshing(true);
            void loadDashboard(false);
          }}
        >
          <Text style={styles.refreshButtonText}>Refresh dashboard</Text>
        </Pressable>

        <Text style={styles.footer}>
          HireMate · Find work. Build your future.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 35,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  loadingText: {
    color: Colors.light.textSecondary,
    marginTop: 12,
    fontSize: 13,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 27,
  },
  brand: {
    color: Colors.light.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  logoutButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  logoutText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  welcomeSection: {
    marginBottom: 25,
  },
  greeting: {
    color: Colors.light.textSecondary,
    fontSize: 15,
  },
  employerName: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 13,
  },
  countText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: 15,
  },
  statNumber: {
    color: Colors.light.primary,
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },
  jobCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  jobHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  jobTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  statusBadge: {
    backgroundColor: Colors.light.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  statusText: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  jobLocation: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },
  jobSalary: {
    color: Colors.light.success,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 9,
  },
  jobStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 15,
    paddingTop: 13,
    gap: 10,
  },
  jobStat: {
    flex: 1,
  },
  jobStatNumber: {
    color: Colors.light.text,
    fontSize: 17,
    fontWeight: '800',
  },
  jobStatLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  moderationNotice: {
    backgroundColor: Colors.light.warningLight,
    borderRadius: Radius.sm,
    padding: 10,
    marginTop: 12,
  },
  moderationText: {
    color: Colors.light.warning,
    fontSize: 12,
    fontWeight: '700',
  },
  moderationReason: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },
  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: 18,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyDescription: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  errorCard: {
    backgroundColor: Colors.light.dangerLight,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 20,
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
    marginTop: 22,
  },
  refreshButtonText: {
    color: Colors.light.white,
    fontWeight: '700',
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 24,
  },
});


