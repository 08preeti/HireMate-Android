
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

type Job = {
  _id: string;
  jobTitle?: string | { en?: string };
  companyName?: string;
  ownerName?: string;
  location?: string | { en?: string };
  description?: string | { en?: string };
  summary?: string;
  skills?: string | { en?: string };
  category?: string | { en?: string };
  salary?: number | string;
  salaryUnit?: string;
  paymentMethod?: string;
  paymentDetails?: string;
  jobType?: string;
  experience?: string;
  vacancies?: number;
  availablePositions?: number;
  isUrgent?: boolean;
  dutyTimings?: string;
  workSchedule?: string;
  startDate?: string;
  duration?: string;
  perks?: string | { en?: string };
  workInstructions?: string;
  toolsProvided?: string | { en?: string };
  landmarks?: (string | { en?: string })[];
  busStop?: string | { en?: string };
  status?: string;
};

type WorkerProfile = {
  name?: string;
  phone?: string;
};

function textOf(value?: string | { en?: string }): string {
  if (typeof value === 'string') return value;
  return value?.en ?? '';
}

function dateOf(value?: string): string {
  if (!value) return 'Not specified';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not specified';

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  if (!value?.trim()) return null;

  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function WorkerJobDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const jobId = Array.isArray(params.id) ? params.id[0] : params.id;

  const { session } = useAuth();
  const token = session?.token;
  const worker = session?.user as WorkerProfile | undefined;

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');

  const loadJob = useCallback(async (refresh = false) => {
    if (!jobId) {
      setError('Job ID is missing.');
      setLoading(false);
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const response = await api.get<Job | { job: Job }>(
        `/jobs/${encodeURIComponent(jobId)}`,
        token,
      );

      const result =
        response && typeof response === 'object' && 'job' in response
          ? response.job
          : response as Job;

      if (!result?._id) {
        throw new Error('Job details were not found.');
      }

      setJob(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load job details.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [jobId, token]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const applyForJob = () => {
    if (!token) {
      Alert.alert('Login required', 'Please sign in to apply for this job.');
      return;
    }

    if (!worker?.name || !worker?.phone) {
      Alert.alert(
        'Profile incomplete',
        'Please complete your worker profile before applying.',
      );
      return;
    }

    if (!job?._id) return;

    Alert.alert(
      'Apply for this job',
      `Submit your application for ${textOf(job.jobTitle) || 'this job'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Application',
          onPress: async () => {
            setApplying(true);

            try {
              await api.post(
                `/applications/${encodeURIComponent(job._id)}/apply`,
                {
                  applicantName: worker.name,
                  applicantContact: worker.phone,
                },
                token,
              );

              Alert.alert(
                'Application submitted',
                'Your application has been submitted successfully.',
                [
                  {
                    text: 'View My Jobs',
                    onPress: () => router.replace('/worker/my-jobs'),
                  },
                  {
                    text: 'Stay Here',
                    style: 'cancel',
                  },
                ],
              );
            } catch (err) {
              Alert.alert(
                'Could not apply',
                err instanceof Error
                  ? err.message
                  : 'Your application could not be submitted.',
              );
            } finally {
              setApplying(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading job details...</Text>
      </View>
    );
  }

  if (error || !job) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {error || 'Job details are unavailable.'}
        </Text>

        <Pressable style={styles.primaryButton} onPress={() => loadJob()}>
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const title = textOf(job.jobTitle) || 'Job Opportunity';
  const location = textOf(job.location);
  const description = textOf(job.description) || job.summary;
  const salary = job.salary
    ? `₹${job.salary}${job.salaryUnit ? ` / ${job.salaryUnit}` : ''}`
    : 'Not specified';

  const isUnavailable =
    job.status === 'closed' ||
    job.status === 'filled' ||
    job.status === 'completed' ||
    job.availablePositions === 0;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadJob(true)}
            colors={[Colors.light.primary]}
          />
        }
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back to Jobs</Text>
        </Pressable>

        {job.isUrgent && (
          <View style={styles.urgentBadge}>
            <Text style={styles.urgentText}>URGENT HIRING</Text>
          </View>
        )}

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.company}>
          {job.companyName || job.ownerName || 'Employer'}
        </Text>

        <View style={styles.highlightCard}>
          <Text style={styles.salary}>{salary}</Text>
          <Text style={styles.location}>
            📍 {location || 'Location not specified'}
          </Text>
          {typeof job.availablePositions === 'number' && (
            <Text style={styles.positions}>
              {job.availablePositions} position
              {job.availablePositions === 1 ? '' : 's'} available
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Information</Text>
          <Detail label="Category" value={textOf(job.category)} />
          <Detail label="Job Type" value={job.jobType?.replace(/_/g, ' ')} />
          <Detail label="Experience" value={job.experience} />
          <Detail label="Payment Method" value={job.paymentMethod} />
          <Detail label="Payment Details" value={job.paymentDetails} />
          <Detail label="Duty Timings" value={job.dutyTimings} />
          <Detail label="Work Schedule" value={job.workSchedule} />
          <Detail label="Start Date" value={dateOf(job.startDate)} />
          <Detail label="Duration" value={job.duration} />
          <Detail label="Vacancies" value={
            typeof job.vacancies === 'number'
              ? String(job.vacancies)
              : undefined
          } />
        </View>

        {description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Job Description</Text>
            <Text style={styles.bodyText}>{description}</Text>
          </View>
        ) : null}

        {textOf(job.skills) ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Required Skills</Text>
            <Text style={styles.bodyText}>{textOf(job.skills)}</Text>
          </View>
        ) : null}

        {textOf(job.perks) ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Benefits and Perks</Text>
            <Text style={styles.bodyText}>{textOf(job.perks)}</Text>
          </View>
        ) : null}

        {textOf(job.toolsProvided) ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tools Provided</Text>
            <Text style={styles.bodyText}>{textOf(job.toolsProvided)}</Text>
          </View>
        ) : null}

        {job.workInstructions ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Work Instructions</Text>
            <Text style={styles.bodyText}>{job.workInstructions}</Text>
          </View>
        ) : null}

        {(job.landmarks?.length || job.busStop) ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Nearby Places</Text>

            {job.landmarks?.map((item, index) => (
              <Text key={index} style={styles.bodyText}>
                • {textOf(item)}
              </Text>
            ))}

            {job.busStop ? (
              <Detail label="Nearest Bus Stop" value={textOf(job.busStop)} />
            ) : null}
          </View>
        ) : null}

        {isUnavailable && (
          <View style={styles.unavailableCard}>
            <Text style={styles.unavailableText}>
              This job is no longer accepting applications.
            </Text>
          </View>
        )}
      </ScrollView>

      {!isUnavailable && (
        <View style={styles.bottomBar}>
          <View style={styles.bottomSalary}>
            <Text style={styles.bottomSalaryLabel}>Salary</Text>
            <Text style={styles.bottomSalaryValue}>{salary}</Text>
          </View>

          <Pressable
            disabled={applying}
            style={[
              styles.applyButton,
              applying && styles.disabledButton,
            ]}
            onPress={applyForJob}
          >
            {applying ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.applyButtonText}>Apply Now</Text>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: 30,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  backButton: {
    paddingVertical: 12,
    marginBottom: 10,
  },
  backText: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
  urgentBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.light.dangerLight,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginBottom: 12,
  },
  urgentText: {
    color: Colors.light.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
    color: Colors.light.text,
  },
  company: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    marginTop: 7,
    marginBottom: 18,
  },
  highlightCard: {
    backgroundColor: Colors.light.primaryLight,
    borderRadius: Radius.xl,
    padding: 18,
    marginBottom: 16,
  },
  salary: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.light.primary,
  },
  location: {
    color: Colors.light.text,
    marginTop: 10,
    fontSize: 14,
  },
  positions: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },
  section: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    padding: 17,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.light.text,
    marginBottom: 13,
  },
  detailRow: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  detailLabel: {
    color: Colors.light.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  bodyText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 15,
    paddingBottom: 20,
    backgroundColor: Colors.light.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  bottomSalary: {
    flex: 1,
  },
  bottomSalaryLabel: {
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  bottomSalaryValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.light.text,
    marginTop: 3,
  },
  applyButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: Radius.md,
    minWidth: 135,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.6,
  },
  unavailableCard: {
    padding: 16,
    backgroundColor: Colors.light.dangerLight,
    borderRadius: Radius.lg,
    marginBottom: 15,
  },
  unavailableText: {
    color: Colors.light.danger,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorText: {
    color: Colors.light.danger,
    textAlign: 'center',
    marginBottom: 15,
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: Radius.md,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  muted: {
    color: Colors.light.textSecondary,
    marginTop: 10,
  },
});
