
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

type Person = {
  id: string;
  fullName?: string;
  companyName?: string;
  contactName?: string;
  city?: string;
  state?: string;
  phone?: string;
  email?: string;
  experienceYears?: number;
  rating?: number;
  reviewCount?: number;
};

type Job = {
  id: string;
  title: string;
  category: string;
  location: string;
  salaryMin: number;
  salaryPeriod: string;
  jobType: string;
  lifecycleStatus: string;
  moderationStatus: string;
  postedAt: string;
};

type TimelineEntry = {
  label: string;
  detail?: string;
  at?: string;
  actor?: string;
};

type AdminApplication = {
  id: string;
  status: string;
  originalStatus: string;
  workStatus: string;
  appliedAt: string | null;
  workStartedAt: string | null;
  workCompletedAt: string | null;
  workCancelledAt: string | null;
  worker: Person | null;
  employer: Person | null;
  job: Job | null;
  timeline: TimelineEntry[];
  coverNote: string;
  workNotes: string;
  workerRating: number | null;
  workerReview: string;
  employerRating: number | null;
  employerReview: string;
};

export default function AdminApplicationDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [application, setApplication] =
    useState<AdminApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplication = useCallback(async () => {
    if (!id) return;

    try {
      setError('');

      const result = await adminAuth.getAdminApplication(id);
      setApplication(result.data as AdminApplication);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load application.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const formatDate = (value?: string | null) => {
    if (!value) return 'Not recorded';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Not recorded'
      : date.toLocaleString();
  };

  const statusColor = (value?: string) => {
    switch (value?.toLowerCase()) {
      case 'completed':
      case 'hired':
      case 'confirmed':
        return '#15803D';
      case 'pending':
      case 'on_the_way':
      case 'arrived':
        return '#B45309';
      case 'rejected':
      case 'withdrawn':
      case 'cancelled':
      case 'declined':
        return '#B91C1C';
      default:
        return Colors.light.primary;
    }
  };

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
        <Text style={styles.error}>
          {error || 'Application not found.'}
        </Text>

        <Pressable style={styles.primaryButton} onPress={loadApplication}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>

        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Back to applications</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back to applications</Text>
        </Pressable>

        <Text style={styles.heading}>
          {application.worker?.fullName || 'Unnamed worker'}
        </Text>

        <Text style={styles.subtitle}>
          Application for {application.job?.title || 'Unavailable job'}
        </Text>

        <View style={styles.statusContainer}>
          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>Application status</Text>
            <Text
              style={[
                styles.statusValue,
                { color: statusColor(application.status) },
              ]}
            >
              {application.status}
            </Text>
          </View>

          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>Work status</Text>
            <Text
              style={[
                styles.statusValue,
                { color: statusColor(application.workStatus) },
              ]}
            >
              {application.workStatus}
            </Text>
          </View>
        </View>

        <View style={styles.idCard}>
          <Text style={styles.smallLabel}>Application ID</Text>
          <Text selectable style={styles.idText}>
            {application.id}
          </Text>
          <Text style={styles.smallLabel}>
            Original status: {application.originalStatus}
          </Text>
        </View>

        <Section title="Application dates">
          <Info label="Applied" value={formatDate(application.appliedAt)} />
          <Info
            label="Work started"
            value={formatDate(application.workStartedAt)}
          />
          <Info
            label="Work completed"
            value={formatDate(application.workCompletedAt)}
          />
          <Info
            label="Work cancelled"
            value={formatDate(application.workCancelledAt)}
          />
        </Section>

        <Section title="Worker information">
          <Info label="Name" value={application.worker?.fullName} />
          <Info label="City" value={application.worker?.city} />
          <Info label="State" value={application.worker?.state} />
          <Info label="Phone" value={application.worker?.phone} />
          <Info label="Email" value={application.worker?.email} />
          <Info
            label="Experience"
            value={
              application.worker?.experienceYears
                ? `${application.worker.experienceYears} years`
                : 'Not provided'
            }
          />
          <Info
            label="Rating"
            value={
              application.worker?.rating
                ? `${application.worker.rating.toFixed(1)} / 5`
                : 'No reviews'
            }
          />

          {application.worker?.id ? (
            <Pressable
              onPress={() =>
                router.push(`/admin/workers/${application.worker?.id}`)
              }
            >
              <Text style={styles.link}>View worker profile →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Employer information">
          <Info
            label="Company"
            value={application.employer?.companyName}
          />
          <Info
            label="Contact person"
            value={application.employer?.contactName}
          />
          <Info label="City" value={application.employer?.city} />
          <Info label="Phone" value={application.employer?.phone} />
          <Info label="Email" value={application.employer?.email} />

          {application.employer?.id ? (
            <Pressable
              onPress={() =>
                router.push(`/admin/employers/${application.employer?.id}`)
              }
            >
              <Text style={styles.link}>View employer profile →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Job information">
          <Info label="Title" value={application.job?.title} />
          <Info label="Category" value={application.job?.category} />
          <Info label="Location" value={application.job?.location} />
          <Info
            label="Pay"
            value={
              application.job?.salaryMin != null
                ? `₹${application.job.salaryMin.toLocaleString()}${
                    application.job.salaryPeriod
                      ? ` / ${application.job.salaryPeriod}`
                      : ''
                  }`
                : 'Not specified'
            }
          />
          <Info label="Job type" value={application.job?.jobType} />
          <Info
            label="Lifecycle"
            value={application.job?.lifecycleStatus}
          />
          <Info
            label="Moderation"
            value={application.job?.moderationStatus}
          />
          <Info
            label="Posted"
            value={formatDate(application.job?.postedAt)}
          />

          {application.job?.id ? (
            <Pressable
              onPress={() =>
                router.push(`/admin/jobs/${application.job?.id}`)
              }
            >
              <Text style={styles.link}>View job details →</Text>
            </Pressable>
          ) : null}
        </Section>

        <Section title="Application timeline">
          {application.timeline?.length ? (
            application.timeline.map((entry, index) => (
              <View
                key={`${entry.label}-${index}`}
                style={styles.timelineItem}
              >
                <View style={styles.timelineDot} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>
                    {entry.label || 'Update'}
                  </Text>

                  <Text style={styles.timelineDate}>
                    {formatDate(entry.at)}
                    {entry.actor ? ` · By ${entry.actor}` : ''}
                  </Text>

                  {entry.detail ? (
                    <Text style={styles.timelineDetail}>
                      {entry.detail}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>
              No timeline entries recorded.
            </Text>
          )}
        </Section>

        <Section title="Cover note">
          <Text style={styles.bodyText}>
            {application.coverNote || 'No cover note submitted.'}
          </Text>

          <Text style={styles.subheading}>Work notes</Text>
          <Text style={styles.bodyText}>
            {application.workNotes || 'No work notes recorded.'}
          </Text>
        </Section>

        <Section title="Ratings and reviews">
          <Text style={styles.subheading}>
            Employer's review of worker
          </Text>
          <Info
            label="Rating"
            value={
              application.workerRating != null
                ? `${application.workerRating} / 5`
                : 'Not rated'
            }
          />
          <Text style={styles.bodyText}>
            {application.workerReview || 'No written review.'}
          </Text>

          <View style={styles.separator} />

          <Text style={styles.subheading}>
            Worker's review of employer
          </Text>
          <Info
            label="Rating"
            value={
              application.employerRating != null
                ? `${application.employerRating} / 5`
                : 'Not rated'
            }
          />
          <Text style={styles.bodyText}>
            {application.employerReview || 'No written review.'}
          </Text>
        </Section>

        <Text style={styles.footerNote}>
          This is a read-only administrative view. Application decisions
          and work-status changes remain controlled by the existing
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
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.light.text,
    marginTop: 18,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 5,
    marginBottom: 17,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  statusCard: {
    flex: 1,
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 13,
  },
  statusLabel: {
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  statusValue: {
    fontSize: 15,
    fontWeight: '800',
    textTransform: 'capitalize',
    marginTop: 7,
  },
  idCard: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 11,
    padding: 14,
    marginTop: 12,
  },
  smallLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginBottom: 5,
  },
  idText: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 9,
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
  link: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 11,
    marginBottom: 17,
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
  timelineDetail: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  subheading: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 9,
    marginBottom: 6,
  },
  bodyText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 15,
  },
  footerNote: {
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
    textAlign: 'center',
    fontSize: 13,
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
