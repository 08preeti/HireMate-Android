
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  Colors,
  Radius,
  Spacing,
} from '../../constants/theme';

type JobInfo = {
  _id?: string;
  jobTitle?: string | { en?: string };
  companyName?: string;
  location?: string | { en?: string };
  salary?: number | string;
  salaryUnit?: string;
};

type Application = {
  _id: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  message?: string;
  job?: JobInfo;
};

function getText(value?: string | { en?: string }): string {
  if (typeof value === 'string') return value;
  return value?.en ?? '';
}

function getStatus(status?: string) {
  const values: Record<string, { label: string; color: string; background: string }> = {
    pending: {
      label: 'Pending',
      color: '#B7791F',
      background: '#FFFBEB',
    },
    accepted: {
      label: 'Offer Received',
      color: '#2563EB',
      background: '#EFF6FF',
    },
    confirmed: {
      label: 'Confirmed',
      color: '#047857',
      background: '#ECFDF5',
    },
    rejected: {
      label: 'Rejected',
      color: '#DC2626',
      background: '#FEF2F2',
    },
    declined: {
      label: 'Declined',
      color: '#DC2626',
      background: '#FEF2F2',
    },
    on_the_way: {
      label: 'On the Way',
      color: '#2563EB',
      background: '#EFF6FF',
    },
    arrived: {
      label: 'Arrived',
      color: '#047857',
      background: '#ECFDF5',
    },
    completed: {
      label: 'Completed',
      color: '#047857',
      background: '#ECFDF5',
    },
    withdrawn: {
      label: 'Withdrawn',
      color: '#6B7280',
      background: '#F3F4F6',
    },
    cancelled: {
      label: 'Cancelled',
      color: '#DC2626',
      background: '#FEF2F2',
    },
  };

  return values[status ?? ''] ?? {
    label: status ?? 'Unknown',
    color: '#6B7280',
    background: '#F3F4F6',
  };
}

function formatDate(value?: string): string {
  if (!value) return 'Date unavailable';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatSalary(job?: JobInfo): string {
  if (!job?.salary) return 'Salary not specified';

  const amount = Number(job.salary);

  const formatted = Number.isFinite(amount)
    ? `₹${amount.toLocaleString('en-IN')}`
    : String(job.salary);

  return job.salaryUnit
    ? `${formatted} / ${job.salaryUnit}`
    : formatted;
}

export default function WorkerMyJobsScreen() {
  const { session } = useAuth();

  const token = session?.token;
  const worker = session?.user as { phone?: string } | undefined;

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async (refresh = false) => {
    if (!token || !worker?.phone) {
      setApplications([]);
      setLoading(false);
      setError('Worker session or phone number is unavailable.');
      return;
    }

    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await api.get<Application[]>(
        `/workers/my-jobs/${encodeURIComponent(worker.phone)}`,
        token,
      );

      setApplications(Array.isArray(response) ? response : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your applications.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const openApplication = (application: Application) => {
    router.push(`/worker/my-jobs/${application._id}`);
  };

  const renderApplication = ({ item }: { item: Application }) => {
    const job = item.job;
    const status = getStatus(item.status);

    return (
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.cardPressed,
        ]}
        onPress={() => openApplication(item)}
      >
        <View style={styles.cardHeader}>
          <View style={styles.jobHeading}>
            <Text style={styles.jobTitle} numberOfLines={2}>
              {getText(job?.jobTitle) || 'Job Application'}
            </Text>

            <Text style={styles.companyName}>
              {job?.companyName || 'Employer'}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: status.background },
            ]}
          >
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>📍</Text>
          <Text style={styles.detailText} numberOfLines={1}>
            {getText(job?.location) || 'Location not specified'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>💰</Text>
          <Text style={styles.detailText}>
            {formatSalary(job)}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>
            Applied: {formatDate(item.createdAt)}
          </Text>

          <View style={styles.viewDetails}>
            <Text style={styles.viewDetailsText}>View Details</Text>
            <Text style={styles.arrow}>›</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color={Colors.light.primary}
        />
        <Text style={styles.loadingText}>
          Loading your applications...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.heading}>My Jobs</Text>
        <Text style={styles.subtitle}>
          Track your applications and job progress.
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryNumber}>
            {applications.length}
          </Text>
          <Text style={styles.summaryLabel}>
            Total Applications
          </Text>
        </View>

        <View style={styles.summaryDivider} />

        <View>
          <Text style={styles.summaryNumber}>
            {applications.filter(
              (item) =>
                item.status === 'confirmed' ||
                item.status === 'on_the_way' ||
                item.status === 'arrived',
            ).length}
          </Text>
          <Text style={styles.summaryLabel}>
            Active Jobs
          </Text>
        </View>

        <View style={styles.summaryDivider} />

        <View>
          <Text style={styles.summaryNumber}>
            {applications.filter(
              (item) => item.status === 'completed',
            ).length}
          </Text>
          <Text style={styles.summaryLabel}>
            Completed
          </Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => loadApplications()}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={applications}
          keyExtractor={(item) => item._id}
          renderItem={renderApplication}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadApplications(true)}
              colors={[Colors.light.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>
                No Applications Yet
              </Text>
              <Text style={styles.emptyDescription}>
                Jobs you apply for will appear here. Start exploring
                available jobs to find your next opportunity.
              </Text>

              <Pressable
                style={styles.browseButton}
                onPress={() => router.push('/worker/jobs')}
              >
                <Text style={styles.browseButtonText}>
                  Find Jobs
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.three,
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    marginTop: 5,
  },
  summaryCard: {
    marginHorizontal: Spacing.four,
    marginBottom: Spacing.four,
    padding: Spacing.four,
    borderRadius: Radius.xl,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.light.primary,
    textAlign: 'center',
  },
  summaryLabel: {
    fontSize: 10,
    color: Colors.light.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 35,
    backgroundColor: Colors.light.border,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 35,
    flexGrow: 1,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    marginBottom: Spacing.three,
  },
  cardPressed: {
    opacity: 0.75,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 15,
  },
  jobHeading: {
    flex: 1,
  },
  jobTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.light.text,
  },
  companyName: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 5,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
    gap: 9,
  },
  detailIcon: {
    fontSize: 14,
  },
  detailText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    flex: 1,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 7,
    paddingTop: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    color: Colors.light.textMuted,
    fontSize: 11,
  },
  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  viewDetailsText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  arrow: {
    color: Colors.light.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
  },
  loadingText: {
    color: Colors.light.textSecondary,
    marginTop: 12,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.xl,
    padding: 25,
    marginTop: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  emptyIcon: {
    fontSize: 38,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.light.text,
  },
  emptyDescription: {
    textAlign: 'center',
    color: Colors.light.textSecondary,
    lineHeight: 21,
    fontSize: 13,
    marginTop: 8,
  },
  browseButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: Radius.md,
    marginTop: 18,
  },
  browseButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  errorCard: {
    margin: Spacing.four,
    padding: 18,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.dangerLight,
    alignItems: 'center',
  },
  errorText: {
    color: Colors.light.danger,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 22,
    paddingVertical: 10,
    backgroundColor: Colors.light.danger,
    borderRadius: Radius.md,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
