
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { adminAuth } from '../../../services/adminAuth';

interface EmployerDetail {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  industry: string;
  city: string;
  state: string;
  address?: string;
  pincode?: string;
  website: string;
  companySize: string;
  about: string;
  status: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  verificationStatus?: string;
  registeredAt: string;
  suspensionReason: string;
  suspendedAt: string | null;
  suspendedUntil?: string | null;
  verification?: {
    status: string;
    verified: boolean;
    submittedAt: string | null;
    reviewedAt: string | null;
    rejectionReason: string;
    notes: string;
    documents: {
      id: string;
      title: string;
      filename: string;
      status: string;
      uploadedAt: string;
    }[];
  };
  jobs: {
    id: string;
    title: string;
    location: string;
    lifecycleStatus: string;
    moderationStatus: string;
    applicationCount: number;
    postedAt: string;
  }[];
  applications: {
    id: string;
    status: string;
    appliedAt: string | null;
    worker: { fullName: string } | null;
    job: { title: string } | null;
  }[];
  completedWork: number;
  jobStats: Record<string, number>;
  reports?: Record<string, unknown>;
}

function formatDate(value?: string | null) {
  if (!value) return 'Not available';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? 'Not available'
    : date.toLocaleDateString();
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>
        {value === undefined || value === null || value === ''
          ? 'Not provided'
          : String(value)}
      </Text>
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

export default function AdminEmployerDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const employerId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [employer, setEmployer] = useState<EmployerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadEmployer = useCallback(async (refresh = false) => {
    if (!employerId) {
      setError('Employer ID is missing.');
      setLoading(false);
      return;
    }

    try {
      setError('');

      if (refresh) setRefreshing(true);
      else setLoading(true);

      const response = await adminAuth.getEmployer(employerId);
      setEmployer(response.data as EmployerDetail);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load employer details.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employerId]);

  useEffect(() => {
    loadEmployer();
  }, [loadEmployer]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#006491" />
        <Text style={styles.loadingText}>Loading employer details...</Text>
      </View>
    );
  }

  if (error || !employer) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {error || 'Employer not found.'}
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => loadEmployer()}
        >
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>

        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Employer details</Text>
          <Text style={styles.headerSubtitle}>Admin workspace</Text>
        </View>

        <Pressable
          onPress={() => loadEmployer(true)}
          style={styles.refreshButton}
        >
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadEmployer(true)}
            colors={['#006491']}
          />
        }
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {employer.companyName?.charAt(0)?.toUpperCase() || 'E'}
            </Text>
          </View>

          <Text style={styles.companyName}>{employer.companyName}</Text>
          <Text style={styles.location}>
            {[employer.city, employer.state].filter(Boolean).join(', ') ||
              'Location not provided'}
          </Text>

          <View style={styles.badgeRow}>
            <Text
              style={[
                styles.badge,
                employer.status === 'suspended'
                  ? styles.redBadge
                  : styles.greenBadge,
              ]}
            >
              {employer.status}
            </Text>

            <Text
              style={[
                styles.badge,
                employer.verified ? styles.greenBadge : styles.orangeBadge,
              ]}
            >
              {employer.verified ? 'Verified' : 'Not verified'}
            </Text>
          </View>
        </View>

        <Section title="Company information">
          <DetailRow label="Company name" value={employer.companyName} />
          <DetailRow label="Contact person" value={employer.contactName} />
          <DetailRow label="Industry" value={employer.industry} />
          <DetailRow label="Company size" value={employer.companySize} />
          <DetailRow label="Email" value={employer.email} />
          <DetailRow label="Phone" value={employer.phone} />
          <DetailRow label="Website" value={employer.website} />
          <DetailRow label="Address" value={employer.address} />
          <DetailRow label="City" value={employer.city} />
          <DetailRow label="State" value={employer.state} />
          <DetailRow label="Pincode" value={employer.pincode} />
          <DetailRow label="About company" value={employer.about} />
        </Section>

        <Section title="Company statistics">
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {Object.values(employer.jobStats || {}).reduce(
                  (sum, value) => sum + value,
                  0,
                )}
              </Text>
              <Text style={styles.statLabel}>Jobs</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {employer.applications?.length || 0}
              </Text>
              <Text style={styles.statLabel}>Applications shown</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {employer.completedWork || 0}
              </Text>
              <Text style={styles.statLabel}>Completed work</Text>
            </View>
          </View>

          <DetailRow
            label="Average rating"
            value={`${Number(employer.rating || 0).toFixed(1)} / 5`}
          />
          <DetailRow label="Reviews" value={employer.reviewCount} />
          <DetailRow
            label="Total reports"
            value={
              typeof employer.reports?.total === 'number'
                ? employer.reports.total
                : 'Not available'
            }
          />
          <DetailRow
            label="Open reports"
            value={
              typeof employer.reports?.open === 'number'
                ? employer.reports.open
                : 'Not available'
            }
          />

          <Text style={styles.subheading}>Job status breakdown</Text>
          {Object.entries(employer.jobStats || {}).length ? (
            Object.entries(employer.jobStats).map(([status, count]) => (
              <DetailRow
                key={status}
                label={status.replace(/_/g, ' ')}
                value={count}
              />
            ))
          ) : (
            <Text style={styles.mutedText}>No job statistics available.</Text>
          )}
        </Section>

        <Section title="Verification">
          <DetailRow
            label="Verification status"
            value={
              employer.verification?.status ||
              employer.verificationStatus
            }
          />
          <DetailRow
            label="Submitted"
            value={formatDate(employer.verification?.submittedAt)}
          />
          <DetailRow
            label="Reviewed"
            value={formatDate(employer.verification?.reviewedAt)}
          />
          <DetailRow
            label="Rejection reason"
            value={employer.verification?.rejectionReason}
          />
          <DetailRow
            label="Review notes"
            value={employer.verification?.notes}
          />

          <Text style={styles.subheading}>Submitted documents</Text>

          {employer.verification?.documents?.length ? (
            employer.verification.documents.map((document) => (
              <View key={document.id} style={styles.recordCard}>
                <Text style={styles.recordTitle}>{document.title}</Text>
                <Text style={styles.recordSubtitle}>
                  {document.filename}
                </Text>
                <Text style={styles.recordMeta}>
                  Status: {document.status}
                </Text>
                <Text style={styles.recordMeta}>
                  Uploaded: {formatDate(document.uploadedAt)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No documents listed.</Text>
          )}
        </Section>

        <Section title="Job listings">
          {employer.jobs?.length ? (
            employer.jobs.map((job) => (
              <View key={job.id} style={styles.recordCard}>
                <Text style={styles.recordTitle}>
                  {job.title || 'Untitled job'}
                </Text>
                <Text style={styles.recordSubtitle}>
                  {job.location || 'Location not provided'}
                </Text>
                <Text style={styles.recordMeta}>
                  Status: {job.lifecycleStatus}
                </Text>
                <Text style={styles.recordMeta}>
                  Moderation: {job.moderationStatus}
                </Text>
                <Text style={styles.recordMeta}>
                  Applications: {job.applicationCount}
                </Text>
                <Text style={styles.recordMeta}>
                  Posted: {formatDate(job.postedAt)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No jobs listed.</Text>
          )}
        </Section>

        <Section title="Recent applications">
          {employer.applications?.length ? (
            employer.applications.map((application) => (
              <View key={application.id} style={styles.recordCard}>
                <Text style={styles.recordTitle}>
                  {application.job?.title || 'Job'}
                </Text>
                <Text style={styles.recordSubtitle}>
                  Worker: {application.worker?.fullName || 'Not available'}
                </Text>
                <Text style={styles.recordMeta}>
                  Status: {application.status}
                </Text>
                <Text style={styles.recordMeta}>
                  Applied: {formatDate(application.appliedAt)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No applications listed.</Text>
          )}
        </Section>

        <Section title="Account information">
          <DetailRow label="Employer ID" value={employer.id} />
          <DetailRow
            label="Registered"
            value={formatDate(employer.registeredAt)}
          />
          <DetailRow
            label="Suspension reason"
            value={employer.suspensionReason}
          />
          <DetailRow
            label="Suspended at"
            value={formatDate(employer.suspendedAt)}
          />
          <DetailRow
            label="Suspended until"
            value={formatDate(employer.suspendedUntil)}
          />
        </Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 15,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: { width: 38 },
  backText: { fontSize: 34, color: '#006491' },
  headerInfo: { flex: 1, marginLeft: 7 },
  headerTitle: { fontSize: 19, fontWeight: '700', color: '#111827' },
  headerSubtitle: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  refreshButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#E8F4F8',
    borderRadius: 8,
  },
  refreshText: { color: '#006491', fontWeight: '600' },
  content: { padding: 16, paddingBottom: 45 },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 22,
    marginBottom: 14,
  },
  avatar: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#E8F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#006491', fontSize: 27, fontWeight: '700' },
  companyName: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
  location: { color: '#6B7280', fontSize: 13, marginTop: 4 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 13 },
  badge: {
    overflow: 'hidden',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  greenBadge: { color: '#166534', backgroundColor: '#DCFCE7' },
  redBadge: { color: '#991B1B', backgroundColor: '#FEE2E2' },
  orangeBadge: { color: '#92400E', backgroundColor: '#FEF3C7' },
  section: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 13,
  },
  detailRow: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: { color: '#6B7280', fontSize: 11, marginBottom: 4 },
  detailValue: { color: '#111827', fontSize: 13, lineHeight: 19 },
  subheading: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 15,
    marginBottom: 9,
  },
  statsGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statBox: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 9,
    padding: 12,
  },
  statValue: { color: '#006491', fontSize: 21, fontWeight: '700' },
  statLabel: { color: '#6B7280', fontSize: 10, marginTop: 4 },
  recordCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 9,
    padding: 12,
    marginBottom: 8,
  },
  recordTitle: { color: '#111827', fontSize: 13, fontWeight: '700' },
  recordSubtitle: { color: '#4B5563', fontSize: 12, marginTop: 4 },
  recordMeta: { color: '#6B7280', fontSize: 11, marginTop: 5 },
  mutedText: { color: '#9CA3AF', fontSize: 12 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    backgroundColor: '#F9FAFB',
  },
  loadingText: { color: '#6B7280', marginTop: 12 },
  errorText: {
    color: '#B91C1C',
    textAlign: 'center',
    marginBottom: 15,
  },
  primaryButton: {
    backgroundColor: '#006491',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '600' },
  backLink: { color: '#006491', marginTop: 16 },
});
