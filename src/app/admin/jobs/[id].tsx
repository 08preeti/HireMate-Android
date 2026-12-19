
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors } from '../../../constants/theme';
import { adminAuth } from '../../../services/adminAuth';

type ModerationAction = 'approve' | 'reject' | 'suspend' | 'restore';

type AdminJob = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: string;
  jobType: string | null;
  skills: string[];
  vacancies: number;
  lifecycleStatus: string;
  moderationStatus: string;
  moderationReason: string;
  moderatedAt: string | null;
  moderatedBy?: { name: string; email: string };
  postedAt: string;
  applicationCount: number;
  employer: {
    id: string | null;
    companyName: string;
    email?: string;
  } | null;
 applications: {
  id: string;
  status: string;
  appliedAt: string;
  worker: { name: string } | null;
}[];
};

const ACTIONS: { label: string; value: ModerationAction }[] = [
  { label: 'Approve', value: 'approve' },
  { label: 'Reject', value: 'reject' },
  { label: 'Suspend', value: 'suspend' },
  { label: 'Restore', value: 'restore' },
];

export default function AdminJobDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [job, setJob] = useState<AdminJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [action, setAction] = useState<ModerationAction>('approve');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const loadJob = useCallback(async () => {
    if (!id) return;

    try {
      setError('');
      const result = await adminAuth.getAdminJob(id);
      setJob(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load job details.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const requiresReason = action === 'reject' || action === 'suspend';

  const submitModeration = () => {
    if (!job || saving) return;

    if (requiresReason && reason.trim().length < 5) {
      Alert.alert(
        'Reason required',
        'Enter a reason containing at least five characters.',
      );
      return;
    }

    const actionLabel = ACTIONS.find(
      (item) => item.value === action,
    )?.label ?? action;

    Alert.alert(
      `Confirm ${actionLabel}`,
      `Are you sure you want to ${action} this job?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style:
            action === 'reject' || action === 'suspend'
              ? 'destructive'
              : 'default',
          onPress: async () => {
            setSaving(true);

            try {
              await adminAuth.moderateAdminJob(job.id, {
                action,
                confirmation: true,
                reason: reason.trim(),
              });

              Alert.alert(
                'Updated',
                'Job moderation has been updated.',
              );

              setReason('');
              await loadJob();
            } catch (err) {
              Alert.alert(
                'Moderation failed',
                err instanceof Error
                  ? err.message
                  : 'Unable to update job moderation.',
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const formatDate = (value?: string | null) => {
    if (!value) return 'Not available';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Not available'
      : date.toLocaleString();
  };

  const formatSalary = () => {
    if (job?.salaryMin == null) return 'Not specified';

    const amount = job.salaryMin.toLocaleString();

    return `₹${amount}${job.salaryPeriod ? ` / ${job.salaryPeriod}` : ''}`;
  };

  const moderationColor = (value: string) => {
    switch (value?.toLowerCase()) {
      case 'approved':
        return '#15803D';
      case 'pending':
        return '#B45309';
      case 'rejected':
      case 'suspended':
        return '#B91C1C';
      default:
        return Colors.light.textSecondary;
    }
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
        <Text style={styles.error}>{error || 'Job not found.'}</Text>
        <Pressable style={styles.primaryButton} onPress={loadJob}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>← Back to jobs</Text>
        </Pressable>

        <Text style={styles.heading}>{job.title || 'Untitled job'}</Text>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Lifecycle</Text>
          <Text style={styles.statusValue}>
            {job.lifecycleStatus || 'Unknown'}
          </Text>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Moderation</Text>
          <Text
            style={[
              styles.statusValue,
              { color: moderationColor(job.moderationStatus) },
            ]}
          >
            {job.moderationStatus || 'Unknown'}
          </Text>
        </View>

        <View style={styles.stats}>
          <Stat label="Applications" value={job.applicationCount} />
          <Stat label="Vacancies" value={job.vacancies} />
          <Stat label="Pay" value={formatSalary()} />
        </View>

        <Section title="Employer">
          <Info label="Company" value={job.employer?.companyName} />
          <Info label="Email" value={job.employer?.email} />
          <Info label="Category" value={job.category} />
          <Info label="Location" value={job.location} />

          {job.employer?.id ? (
            <Pressable
              onPress={() =>
                router.push(`/admin/employers/${job.employer?.id}`)
              }
            >
              <Text style={styles.link}>View employer details →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Job description">
          <Text style={styles.description}>
            {job.description || 'No description provided.'}
          </Text>

          <Info label="Job type" value={job.jobType} />
          <Info label="Salary period" value={job.salaryPeriod} />
          <Info label="Posted" value={formatDate(job.postedAt)} />
        </Section>

        <Section title="Required skills">
          {job.skills?.length ? (
            <View style={styles.skills}>
              {job.skills.map((skill, index) => (
                <Text key={`${skill}-${index}`} style={styles.skill}>
                  {skill}
                </Text>
              ))}
            </View>
          ) : (
            <Text style={styles.muted}>No skills listed.</Text>
          )}
        </Section>

        {job.moderationStatus !== 'approved' ? (
          <Section title="Moderation history">
            <Info
              label="Reason"
              value={job.moderationReason || 'No reason recorded'}
            />
            <Info
              label="Moderated at"
              value={formatDate(job.moderatedAt)}
            />
            <Info
              label="Moderated by"
              value={job.moderatedBy?.name}
            />
          </Section>
        ) : null}

        <Section title="Moderate this job">
          <Text style={styles.muted}>
            Moderation controls are available only to admins with
            jobs.manage permission.
          </Text>

          {ACTIONS.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setAction(item.value)}
              style={[
                styles.actionOption,
                action === item.value && styles.actionSelected,
              ]}
            >
              <View style={styles.radio}>
                {action === item.value ? (
                  <View style={styles.radioInner} />
                ) : null}
              </View>
              <Text style={styles.actionText}>{item.label}</Text>
            </Pressable>
          ))}

          <Text style={styles.inputLabel}>
            Reason {requiresReason ? '(required)' : '(optional)'}
          </Text>

          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="Enter moderation reason..."
            placeholderTextColor={Colors.light.textMuted}
            multiline
            textAlignVertical="top"
            style={styles.reasonInput}
          />

          {requiresReason ? (
            <Text style={styles.hint}>
              Enter at least five characters.
            </Text>
          ) : null}

          <Pressable
            disabled={saving}
            onPress={submitModeration}
            style={[styles.primaryButton, saving && styles.disabled]}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Confirm moderation action
              </Text>
            )}
          </Pressable>
        </Section>

        <Section title="Applications">
          {job.applications?.length ? (
            job.applications.map((application) => (
              <Pressable
                key={application.id}
                style={styles.applicationCard}
                onPress={() =>
                  router.push(`/admin/applications/${application.id}`)
                }
              >
                <Text style={styles.applicationName}>
                  {application.worker?.name || 'Worker'}
                </Text>
                <Text style={styles.muted}>
                  Application: {application.status}
                </Text>
                <Text style={styles.muted}>
                 Application: {application.status}
                </Text>
                <Text style={styles.date}>
                  Applied: {formatDate(application.appliedAt)}
                </Text>
                <Text style={styles.link}>View application →</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.muted}>No applications yet.</Text>
          )}
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || 'Not provided'}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 18,
    paddingBottom: 45,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
    gap: 14,
    backgroundColor: Colors.light.background,
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.light.text,
    marginTop: 18,
    marginBottom: 16,
  },
  backText: {
    color: Colors.light.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  statusLabel: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  statusValue: {
    color: Colors.light.text,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  statCard: {
    flex: 1,
    minHeight: 80,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 11,
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.light.text,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.light.textSecondary,
    marginTop: 5,
  },
  section: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    padding: 15,
    marginTop: 16,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 13,
  },
  infoRow: {
    paddingVertical: 7,
  },
  infoLabel: {
    color: Colors.light.textMuted,
    fontSize: 11,
    marginBottom: 3,
  },
  infoValue: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '600',
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 12,
  },
  skills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skill: {
    backgroundColor: Colors.light.background,
    color: Colors.light.text,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
  },
  link: {
    color: Colors.light.primary,
    fontWeight: '700',
    fontSize: 12,
    marginTop: 10,
  },
  actionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    marginBottom: 8,
  },
  actionSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.backgroundSelected,
  },
  radio: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
  },
  actionText: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '600',
  },
  inputLabel: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 7,
  },
  reasonInput: {
    minHeight: 95,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    padding: 12,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    fontSize: 13,
  },
  hint: {
    fontSize: 11,
    color: Colors.light.textMuted,
    marginTop: 6,
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.6,
  },
  applicationCard: {
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    marginBottom: 9,
  },
  applicationName: {
    color: Colors.light.text,
    fontWeight: '800',
    fontSize: 14,
    marginBottom: 6,
  },
  date: {
    color: Colors.light.textMuted,
    fontSize: 11,
    marginTop: 5,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  error: {
    color: '#B91C1C',
    textAlign: 'center',
    fontSize: 14,
  },
});
