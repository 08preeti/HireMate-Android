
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
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type Application = {
  _id: string;
  status?: string;
  applicantName?: string;
  applicantContact?: string;
  message?: string;
  createdAt?: string;
  job?: {
    _id?: string;
    jobTitle?: string | { en?: string };
    companyName?: string;
    location?: string | { en?: string };
    salary?: number | string;
  };
  worker?: {
    name?: string;
    phone?: string;
    skills?: string;
    location?: string;
    rating?: number | string;
  };
};

type ApplicationsResponse = {
  applications?: Application[];
};

function displayText(value?: string | { en?: string }): string {
  if (!value) return '';
  return typeof value === 'string' ? value : value.en ?? '';
}

function formatStatus(status?: string): string {
  if (!status) return 'Pending';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(value?: string): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function EmployerApplications() {
  const router = useRouter();
  const { session } = useAuth();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async (showLoader = true) => {
    if (!session || session.role !== 'employer') {
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);
    setError('');

    try {
      const response = await api.get<ApplicationsResponse>(
        '/applications/employer',
        session.token,
      );

      setApplications(
        Array.isArray(response.applications) ? response.applications : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load applications.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleDecision = (
    application: Application,
    decision: 'accepted' | 'declined',
  ) => {
    const applicant =
      application.applicantName ||
      application.worker?.name ||
      'this applicant';

    const action = decision === 'accepted' ? 'accept' : 'decline';

    Alert.alert(
      `${decision === 'accepted' ? 'Accept' : 'Decline'} application`,
      `Are you sure you want to ${action} ${applicant}'s application?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: decision === 'accepted' ? 'Accept' : 'Decline',
          style: decision === 'declined' ? 'destructive' : 'default',
          onPress: async () => {
            if (!session || session.role !== 'employer') return;

            setProcessingId(application._id);

            try {
              await api.put(
                `/applications/decision/${application._id}`,
                { decision },
                session.token,
              );

              Alert.alert(
                'Success',
                decision === 'accepted'
                  ? 'The application has been accepted.'
                  : 'The application has been declined.',
              );

              await loadApplications(false);
            } catch (err) {
              Alert.alert(
                'Action failed',
                err instanceof Error
                  ? err.message
                  : 'Unable to update this application.',
              );
            } finally {
              setProcessingId(null);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading applications...</Text>
      </SafeAreaView>
    );
  }

  if (!session || session.role !== 'employer') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.emptyTitle}>Employer login required</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/employer/login')}
        >
          <Text style={styles.primaryButtonText}>Employer Login</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const pendingCount = applications.filter(
    (item) => !item.status || item.status === 'pending',
  ).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadApplications(false);
            }}
            tintColor={Colors.light.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HireMate</Text>
            <Text style={styles.headerSubtitle}>Employer Applications</Text>
          </View>

          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/employer/dashboard')}
          >
            <Text style={styles.backButtonText}>Dashboard</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Applications</Text>
        <Text style={styles.subtitle}>
          Review workers who have applied to your job postings.
        </Text>

        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{applications.length}</Text>
            <Text style={styles.summaryLabel}>Total applications</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{pendingCount}</Text>
            <Text style={styles.summaryLabel}>Awaiting decision</Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadApplications()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {applications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No applications yet</Text>
            <Text style={styles.emptyDescription}>
              Applications submitted by workers will appear here.
            </Text>
          </View>
        ) : (
          applications.map((application) => {
            const applicantName =
              application.applicantName ||
              application.worker?.name ||
              'Worker';

            const contact =
              application.applicantContact ||
              application.worker?.phone;

            const jobTitle =
              displayText(application.job?.jobTitle) || 'Job posting';

            const isPending =
              !application.status || application.status === 'pending';

            const isProcessing = processingId === application._id;

            return (
              <View key={application._id} style={styles.applicationCard}>
                <View style={styles.cardTop}>
                  <View style={styles.applicantAvatar}>
                    <Text style={styles.avatarText}>
                      {applicantName.charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.applicantInfo}>
                    <Text style={styles.applicantName}>{applicantName}</Text>
                    <Text style={styles.applicationDate}>
                      Applied {formatDate(application.createdAt)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      isPending ? styles.pendingBadge : styles.otherBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isPending ? styles.pendingText : styles.otherText,
                      ]}
                    >
                      {formatStatus(application.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <Text style={styles.jobLabel}>Applied for</Text>
                <Text style={styles.jobTitle}>{jobTitle}</Text>

                {application.job?.location ? (
                  <Text style={styles.detailText}>
                    Location: {displayText(application.job.location)}
                  </Text>
                ) : null}

                {contact ? (
                  <Text style={styles.detailText}>
                    Contact: {contact}
                  </Text>
                ) : null}

                {application.worker?.skills ? (
                  <Text style={styles.detailText}>
                    Skills: {application.worker.skills}
                  </Text>
                ) : null}

                {application.message ? (
                  <View style={styles.messageBox}>
                    <Text style={styles.messageLabel}>Applicant message</Text>
                    <Text style={styles.messageText}>
                      {application.message}
                    </Text>
                  </View>
                ) : null}

                {isPending ? (
                  <View style={styles.actions}>
                    <Pressable
                      style={[
                        styles.declineButton,
                        isProcessing && styles.disabledButton,
                      ]}
                      disabled={isProcessing}
                      onPress={() =>
                        handleDecision(application, 'declined')
                      }
                    >
                      <Text style={styles.declineButtonText}>Decline</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.acceptButton,
                        isProcessing && styles.disabledButton,
                      ]}
                      disabled={isProcessing}
                      onPress={() =>
                        handleDecision(application, 'accepted')
                      }
                    >
                      {isProcessing ? (
                        <ActivityIndicator color={Colors.light.white} />
                      ) : (
                        <Text style={styles.acceptButtonText}>Accept</Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        <Pressable
          style={styles.refreshButton}
          onPress={() => {
            setRefreshing(true);
            void loadApplications(false);
          }}
        >
          <Text style={styles.refreshButtonText}>Refresh applications</Text>
        </Pressable>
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
    maxWidth: 800,
    width: '100%',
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
  backButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.full,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  backButtonText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 20,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: 18,
    marginBottom: 22,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryNumber: {
    color: Colors.light.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  summaryLabel: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: Colors.light.border,
    marginHorizontal: 12,
  },
  applicationCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 13,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  applicantAvatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: Colors.light.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.light.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  applicantInfo: {
    flex: 1,
  },
  applicantName: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '800',
  },
  applicationDate: {
    color: Colors.light.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  pendingBadge: {
    backgroundColor: Colors.light.warningLight,
  },
  otherBadge: {
    backgroundColor: Colors.light.primaryLight,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  pendingText: {
    color: Colors.light.warning,
  },
  otherText: {
    color: Colors.light.primary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 14,
  },
  jobLabel: {
    color: Colors.light.textMuted,
    fontSize: 11,
  },
  jobTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  detailText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
  messageBox: {
    backgroundColor: Colors.light.surfaceSecondary,
    borderRadius: Radius.md,
    padding: 12,
    marginTop: 12,
  },
  messageLabel: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 5,
  },
  messageText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  declineButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.danger,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  declineButtonText: {
    color: Colors.light.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  acceptButton: {
    flex: 1,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  acceptButtonText: {
    color: Colors.light.white,
    fontSize: 13,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.55,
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
  refreshButtonText: {
    color: Colors.light.white,
    fontSize: 14,
    fontWeight: '700',
  },
});


