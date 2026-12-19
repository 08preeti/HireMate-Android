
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
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../services/api';
import { Colors, Radius, Spacing } from '../../../constants/theme';

type ApplicationJob = {
  _id?: string;
  jobTitle?: string | { en?: string };
  companyName?: string;
  location?: string | { en?: string };
  salary?: number | string;
  salaryUnit?: string;
  description?: string | { en?: string };
};

type WorkerApplication = {
  _id: string;
  status?: string;
  message?: string;
  createdAt?: string;
  completionRequestedAt?: string;
  completionRejection?: { reason?: string };
  completedAt?: string;
  timeline?: {
    event: string;
    at: string;
    by: string;
    note?: string;
  }[];
  job?: ApplicationJob;
};

function localized(value?: string | { en?: string }): string {
  if (typeof value === 'string') return value;
  return value?.en ?? '';
}

function statusLabel(status?: string): string {
  const labels: Record<string, string> = {
    pending: 'Application Pending',
    accepted: 'Offer Received',
    confirmed: 'Job Confirmed',
    rejected: 'Offer Rejected',
    declined: 'Application Declined',
    on_the_way: 'On the Way',
    arrived: 'Arrived',
    completed: 'Completed',
    withdrawn: 'Withdrawn',
    cancelled: 'Cancelled',
  };

  return labels[status ?? ''] ?? 'Unknown Status';
}

function formatDate(value?: string): string {
  if (!value) return 'Not available';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleString();
}

export default function WorkerApplicationDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const applicationId = Array.isArray(params.id) ? params.id[0] : params.id;

  const { session } = useAuth();
  const token = session?.token;
  const worker = session?.user as { phone?: string } | undefined;

  const [application, setApplication] =
    useState<WorkerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadApplication = useCallback(async (refresh = false) => {
    if (!token || !worker?.phone || !applicationId) {
      setLoading(false);
      setError('Your session or application information is unavailable.');
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const response = await api.get<WorkerApplication[]>(
        `/workers/my-jobs/${encodeURIComponent(worker.phone)}`,
        token,
      );

      const found = Array.isArray(response)
        ? response.find((item) => item._id === applicationId)
        : undefined;

      if (!found) {
        setApplication(null);
        setError('This application could not be found.');
      } else {
        setApplication(found);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load application details.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone, applicationId]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const performAction = async (
    action: 'confirm' | 'reject' | 'on_the_way' | 'arrived' | 'completion',
  ) => {
    if (!token || !application) return;

    const messages: Record<typeof action, string> = {
      confirm: 'Confirm this employer offer?',
      reject: 'Reject this employer offer?',
      on_the_way: 'Mark yourself as on the way to the job?',
      arrived: 'Confirm that you have arrived at the job location?',
      completion: 'Send a job completion request to the employer?',
    };

    Alert.alert('Confirm action', messages[action], [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue',
        onPress: async () => {
          setBusy(true);

          try {
            if (action === 'confirm' || action === 'reject') {
              await api.put(
                `/applications/offer/${application._id}`,
                {
                  response: action === 'confirm' ? 'confirmed' : 'rejected',
                },
                token,
              );
            } else if (action === 'on_the_way' || action === 'arrived') {
              await api.put(
                `/applications/status/${application._id}`,
                { status: action },
                token,
              );
            } else {
              await api.put(
                `/applications/completion-request/${application._id}`,
                {},
                token,
              );
            }

            Alert.alert('Success', 'Your application has been updated.');
            await loadApplication(true);
          } catch (err) {
            Alert.alert(
              'Action failed',
              err instanceof Error
                ? err.message
                : 'Could not update this application.',
            );
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const job = application?.job;
  const status = application?.status ?? '';

  const salary = job?.salary
    ? `₹${job.salary}${job.salaryUnit ? ` / ${job.salaryUnit}` : ''}`
    : 'Not specified';

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading application...</Text>
      </View>
    );
  }

  if (error || !application) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error || 'Application not found.'}</Text>
        <Pressable style={styles.primaryButton} onPress={() => loadApplication()}>
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadApplication(true)}
        />
      }
    >
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Back to My Jobs</Text>
      </Pressable>

      <Text style={styles.heading}>Application Details</Text>
      <Text style={styles.subtitle}>
        Track your application and job progress.
      </Text>

      <View style={styles.jobCard}>
        <Text style={styles.jobTitle}>
          {localized(job?.jobTitle) || 'Job'}
        </Text>
        <Text style={styles.company}>
          {job?.companyName || 'Employer'}
        </Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Location</Text>
          <Text style={styles.infoValue}>
            {localized(job?.location) || 'Not specified'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Salary</Text>
          <Text style={styles.infoValue}>{salary}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Applied</Text>
          <Text style={styles.infoValue}>
            {formatDate(application.createdAt)}
          </Text>
        </View>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <Text style={styles.statusValue}>{statusLabel(status)}</Text>
        <Text style={styles.muted}>
          Pull down to refresh the latest status.
        </Text>
      </View>

      {application.message ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Application Message</Text>
          <Text style={styles.bodyText}>{application.message}</Text>
        </View>
      ) : null}

      {application.completionRejection?.reason ? (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Completion Request Update</Text>
          <Text style={styles.bodyText}>
            {application.completionRejection.reason}
          </Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Application Timeline</Text>

        {application.timeline?.length ? (
          [...application.timeline]
            .sort(
              (a, b) =>
                new Date(a.at).getTime() - new Date(b.at).getTime(),
            )
            .map((event, index) => (
              <View key={`${event.event}-${index}`} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>
                    {statusLabel(event.event)}
                  </Text>
                  <Text style={styles.muted}>{formatDate(event.at)}</Text>
                  {event.note ? (
                    <Text style={styles.bodyText}>{event.note}</Text>
                  ) : null}
                </View>
              </View>
            ))
        ) : (
          <Text style={styles.muted}>No timeline updates yet.</Text>
        )}
      </View>

      {status === 'accepted' && (
        <View style={styles.actionSection}>
          <Text style={styles.sectionTitle}>Employer Offer</Text>
          <Text style={styles.bodyText}>
            The employer has accepted your application. Confirm the offer if
            you want to reserve the position.
          </Text>

          <Pressable
            disabled={busy}
            style={styles.primaryButton}
            onPress={() => performAction('confirm')}
          >
            <Text style={styles.primaryButtonText}>Confirm Offer</Text>
          </Pressable>

          <Pressable
            disabled={busy}
            style={styles.secondaryButton}
            onPress={() => performAction('reject')}
          >
            <Text style={styles.secondaryButtonText}>Reject Offer</Text>
          </Pressable>
        </View>
      )}

      {status === 'confirmed' && (
        <View style={styles.actionSection}>
          <Text style={styles.bodyText}>
            Your position is confirmed. Update your status when you begin
            travelling to the job.
          </Text>
          <Pressable
            disabled={busy}
            style={styles.primaryButton}
            onPress={() => performAction('on_the_way')}
          >
            <Text style={styles.primaryButtonText}>I'm On the Way</Text>
          </Pressable>
        </View>
      )}

      {status === 'on_the_way' && (
        <View style={styles.actionSection}>
          <Text style={styles.bodyText}>
            When you reach the job location, update your arrival status.
          </Text>
          <Pressable
            disabled={busy}
            style={styles.primaryButton}
            onPress={() => performAction('arrived')}
          >
            <Text style={styles.primaryButtonText}>I Have Arrived</Text>
          </Pressable>
        </View>
      )}

      {status === 'arrived' && !application.completionRequestedAt && (
        <View style={styles.actionSection}>
          <Text style={styles.bodyText}>
            When the work is finished, send a completion request to the
            employer for confirmation.
          </Text>
          <Pressable
            disabled={busy}
            style={styles.primaryButton}
            onPress={() => performAction('completion')}
          >
            <Text style={styles.primaryButtonText}>
              Request Job Completion
            </Text>
          </Pressable>
        </View>
      )}

      {application.completionRequestedAt && status !== 'completed' && (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Completion Request Sent</Text>
          <Text style={styles.bodyText}>
            Waiting for the employer to review your completion request.
          </Text>
          <Text style={styles.muted}>
            {formatDate(application.completionRequestedAt)}
          </Text>
        </View>
      )}

      {status === 'completed' && (
        <View style={styles.completedCard}>
          <Text style={styles.completedTitle}>Job Completed</Text>
          <Text style={styles.bodyText}>
            This application has been marked as completed.
          </Text>
          {application.completedAt ? (
            <Text style={styles.muted}>
              {formatDate(application.completedAt)}
            </Text>
          ) : null}
        </View>
      )}

      {busy && (
        <View style={styles.busyRow}>
          <ActivityIndicator color={Colors.light.primary} />
          <Text style={styles.muted}>Updating application...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, paddingBottom: 40 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    marginTop: 5,
    marginBottom: 18,
  },
  backButton: { paddingVertical: 10, marginBottom: 8 },
  backText: { color: Colors.light.primary, fontWeight: '700' },
  jobCard: {
    padding: 18,
    borderRadius: Radius.xl,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 14,
  },
  jobTitle: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  company: { color: Colors.light.textSecondary, marginTop: 5, marginBottom: 15 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  infoLabel: { color: Colors.light.textSecondary, fontSize: 13 },
  infoValue: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  statusCard: {
    padding: 18,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.primaryLight,
    marginBottom: 14,
  },
  statusValue: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.light.primary,
    marginVertical: 8,
  },
  section: {
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.light.text,
    marginBottom: 12,
  },
  bodyText: { color: Colors.light.textSecondary, lineHeight: 20 },
  timelineRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
    marginTop: 5,
  },
  timelineContent: { flex: 1 },
  timelineTitle: { fontWeight: '700', color: Colors.light.text },
  muted: { color: Colors.light.textMuted, fontSize: 12, marginTop: 4 },
  actionSection: {
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 14,
    gap: 10,
  },
  primaryButton: {
    padding: 15,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '800' },
  secondaryButton: {
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.danger,
    alignItems: 'center',
  },
  secondaryButtonText: { color: Colors.light.danger, fontWeight: '700' },
  notice: {
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.warningLight,
    marginBottom: 14,
  },
  noticeTitle: {
    color: Colors.light.text,
    fontWeight: '800',
    marginBottom: 7,
  },
  completedCard: {
    padding: 18,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.successLight,
    marginBottom: 14,
  },
  completedTitle: {
    color: Colors.light.success,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  busyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 16,
  },
  error: { color: Colors.light.danger, textAlign: 'center' },
});

