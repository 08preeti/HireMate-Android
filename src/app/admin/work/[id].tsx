
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors } from '../../../constants/theme';
import { adminAuth } from '../../../services/adminAuth';

type WorkPerson = {
  id: string;
  fullName?: string;
  companyName?: string;
  contactName?: string;
  city?: string;
  state?: string;
  phone?: string;
  email?: string;
  skills?: string[];
  experienceYears?: number;
  rating?: number;
  reviewCount?: number;
  status?: string;
};

type WorkJob = {
  id: string;
  title?: string;
  category?: string;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryPeriod?: string;
  description?: string;
  jobType?: string;
  lifecycleStatus?: string;
  moderationStatus?: string;
  vacancies?: number;
  postedAt?: string;
};

type TimelineEntry = {
  label: string;
  detail?: string;
  at?: string;
  actor?: string;
};

type WorkDetails = {
  id: string;
  workStatus: string;
  workStartedAt?: string | null;
  workCompletedAt?: string | null;
  workCancelledAt?: string | null;
  appliedAt?: string | null;
  worker: WorkPerson | null;
  employer: WorkPerson | null;
  job: WorkJob | null;
  timeline: TimelineEntry[];
  workNotes?: string;
  workerRating?: number | null;
  workerReview?: string;
  readOnly?: true;
};

export default function AdminWorkDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [work, setWork] = useState<WorkDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWork = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError('');

      const result = await adminAuth.getAdminWork(id);
      setWork(result.data as WorkDetails);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load work details.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadWork();
  }, [loadWork]);

  const formatDate = (value?: string | null) => {
    if (!value) return 'Not recorded';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Not recorded'
      : date.toLocaleString();
  };

  const getStatusColor = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return '#15803D';
      case 'cancelled':
        return '#B91C1C';
      case 'on_the_way':
      case 'arrived':
        return '#B45309';
      default:
        return Colors.light.primary;
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading work details...</Text>
      </View>
    );
  }

  if (error || !work) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {error || 'Work record not found.'}
        </Text>

        <Pressable style={styles.primaryButton} onPress={loadWork}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>

        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Back to Work Management</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back to Work Management</Text>
        </Pressable>

        <Text style={styles.heading}>
          {work.job?.title || 'Work details'}
        </Text>

        <Text style={styles.subtitle}>
          {work.job?.category || 'Work assignment'}
        </Text>

        <View style={styles.statusCard}>
          <Text style={styles.label}>Current work status</Text>
          <Text
            style={[
              styles.status,
              { color: getStatusColor(work.workStatus) },
            ]}
          >
            {(work.workStatus || 'unknown').replace(/_/g, ' ')}
          </Text>
          <Text style={styles.readOnly}>Read-only administrative record</Text>
        </View>

        <Section title="Work information">
          <Info label="Work record ID" value={work.id} />
          <Info label="Job title" value={work.job?.title} />
          <Info label="Category" value={work.job?.category} />
          <Info label="Location" value={work.job?.location} />
          <Info label="Job type" value={work.job?.jobType} />
          <Info
            label="Job lifecycle"
            value={work.job?.lifecycleStatus}
          />
          <Info
            label="Moderation status"
            value={work.job?.moderationStatus}
          />
          <Info
            label="Salary"
            value={
              work.job?.salaryMin != null
                ? `₹${work.job.salaryMin.toLocaleString()}${
                    work.job.salaryPeriod
                      ? ` / ${work.job.salaryPeriod}`
                      : ''
                  }`
                : 'Not specified'
            }
          />
          <Info
            label="Vacancies"
            value={work.job?.vacancies}
          />

          {work.job?.description ? (
            <>
              <Text style={styles.subheading}>Job description</Text>
              <Text style={styles.bodyText}>
                {work.job.description}
              </Text>
            </>
          ) : null}

          {work.job?.id ? (
            <Pressable
              onPress={() => router.push(`/admin/jobs/${work.job?.id}`)}
            >
              <Text style={styles.link}>View job details →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Worker information">
          <Info label="Name" value={work.worker?.fullName} />
          <Info label="Phone" value={work.worker?.phone} />
          <Info label="Email" value={work.worker?.email} />
          <Info label="City" value={work.worker?.city} />
          <Info label="State" value={work.worker?.state} />
          <Info
            label="Experience"
            value={
              work.worker?.experienceYears != null
                ? `${work.worker.experienceYears} years`
                : undefined
            }
          />
          <Info
            label="Rating"
            value={
              work.worker?.rating != null
                ? `${work.worker.rating} / 5`
                : 'Not rated'
            }
          />
          <Info
            label="Reviews"
            value={work.worker?.reviewCount}
          />

          {work.worker?.skills?.length ? (
            <Text style={styles.bodyText}>
              Skills: {work.worker.skills.join(', ')}
            </Text>
          ) : null}

          {work.worker?.id ? (
            <Pressable
              onPress={() =>
                router.push(`/admin/workers/${work.worker?.id}`)
              }
            >
              <Text style={styles.link}>View worker profile →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Employer information">
          <Info
            label="Company"
            value={work.employer?.companyName}
          />
          <Info
            label="Contact person"
            value={work.employer?.contactName}
          />
          <Info label="Phone" value={work.employer?.phone} />
          <Info label="Email" value={work.employer?.email} />
          <Info label="City" value={work.employer?.city} />
          <Info label="State" value={work.employer?.state} />

          {work.employer?.id ? (
            <Pressable
              onPress={() =>
                router.push(`/admin/employers/${work.employer?.id}`)
              }
            >
              <Text style={styles.link}>View employer profile →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Work dates">
          <Info label="Applied" value={formatDate(work.appliedAt)} />
          <Info
            label="Work started"
            value={formatDate(work.workStartedAt)}
          />
          <Info
            label="Work completed"
            value={formatDate(work.workCompletedAt)}
          />
          <Info
            label="Work cancelled"
            value={formatDate(work.workCancelledAt)}
          />
        </Section>

        <Section title="Work timeline">
          {work.timeline?.length ? (
            work.timeline.map((entry, index) => (
              <View
                key={`${entry.label}-${index}`}
                style={styles.timelineItem}
              >
                <View style={styles.timelineDot} />

                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>
                    {entry.label || 'Work update'}
                  </Text>

                  <Text style={styles.timelineDate}>
                    {formatDate(entry.at)}
                  </Text>

                  {entry.actor ? (
                    <Text style={styles.timelineMeta}>
                      Recorded by: {entry.actor}
                    </Text>
                  ) : null}

                  {entry.detail ? (
                    <Text style={styles.bodyText}>
                      {entry.detail}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>
              No timeline entries are available.
            </Text>
          )}
        </Section>

        <Section title="Work notes and review">
          <Text style={styles.subheading}>Work notes</Text>
          <Text style={styles.bodyText}>
            {work.workNotes || 'No work notes recorded.'}
          </Text>

          <View style={styles.separator} />

          <Text style={styles.subheading}>Worker rating</Text>
          <Info
            label="Rating"
            value={
              work.workerRating != null
                ? `${work.workerRating} / 5`
                : 'Not rated'
            }
          />

          <Text style={styles.subheading}>Worker review</Text>
          <Text style={styles.bodyText}>
            {work.workerReview || 'No review submitted.'}
          </Text>
        </Section>

        <Text style={styles.footer}>
          This record is provided for administrative monitoring.
          Changes to work assignments must use the existing authorised
          Worker and Employer workflows.
        </Text>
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

function Info({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>
        {value !== undefined && value !== null && value !== ''
          ? String(value)
          : 'Not provided'}
      </Text>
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
  back: {
    color: Colors.light.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 18,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 5,
    marginBottom: 17,
  },
  statusCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 13,
    padding: 16,
  },
  label: {
    color: Colors.light.textMuted,
    fontSize: 11,
  },
  status: {
    fontSize: 19,
    fontWeight: '800',
    textTransform: 'capitalize',
    marginTop: 7,
  },
  readOnly: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 8,
  },
  section: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    padding: 15,
    marginTop: 15,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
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
  subheading: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 6,
  },
  bodyText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  link: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 11,
    marginBottom: 18,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  timelineDate: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 4,
  },
  timelineMeta: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 3,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 14,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 18,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  error: {
    color: '#B91C1C',
    fontSize: 13,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 9,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
