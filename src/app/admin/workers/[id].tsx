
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

interface WorkerDetail {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  address?: string;
  pincode?: string;
  skills: string[];
  experienceYears: number;
  experienceDetails?: string;
  serviceAreas?: string[];
  bio: string;
  availability: string;
  status: string;
  verified?: boolean;
  verificationStatus?: string;
  verificationSubmittedAt?: string | null;
  verificationReviewedAt?: string | null;
  rejectionReason?: string;
  rating: number;
  reviewCount: number;
  completedJobs: number;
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
    missingFields: string[];
    completeness?: {
      percent: number;
      readyForVerification: boolean;
      missingRequired: { key: string; label: string }[];
    };
    documents: {
      id: string;
      docType: string;
      title: string;
      filename: string;
      status: string;
      uploadedAt: string;
    }[];
    history: {
      event: string;
      status: string;
      note?: string;
      at: string;
    }[];
  };
  reports?: {
    total: number;
    open: number;
    items: {
      id: string;
      reference: string;
      status: string;
      category: string;
      submittedAt: string;
    }[];
  };
  strikes?: {
    activeCount: number;
    reviewFlag: boolean;
    items: {
      reportRef: string;
      reason: string;
      createdAt: string;
      expiresAt: string;
    }[];
  };
  applications?: {
    id: string;
    status: string;
    appliedAt: string | null;
    job?: { title: string };
    employer?: { companyName: string };
  }[];
  workHistory?: {
    id: string;
    workStatus: string;
    workStartedAt?: string | null;
    workCompletedAt?: string | null;
    job?: { title: string };
  }[];
  stats?: {
    totalApplications: number;
    activeWork: number;
    completedWork: number;
    byStatus: Record<string, number>;
  };
  applicationStats?: Record<string, number>;
  jobCount?: number;
}

function formatDate(value?: string | null) {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString();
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

export default function AdminWorkerDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const workerId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [worker, setWorker] = useState<WorkerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadWorker = useCallback(async (refresh = false) => {
    if (!workerId) {
      setError('Worker ID is missing.');
      setLoading(false);
      return;
    }

    try {
      setError('');

      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await adminAuth.getWorker(workerId);
      setWorker(response.data as WorkerDetail);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load worker details.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [workerId]);

  useEffect(() => {
    loadWorker();
  }, [loadWorker]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#006491" />
        <Text style={styles.loadingText}>Loading worker details...</Text>
      </View>
    );
  }

  if (error || !worker) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {error || 'Worker not found.'}
        </Text>
        <Pressable style={styles.primaryButton} onPress={() => loadWorker()}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const verification = worker.verification;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Worker details</Text>
          <Text style={styles.headerSubtitle}>Admin workspace</Text>
        </View>

        <Pressable onPress={() => loadWorker(true)} style={styles.refreshButton}>
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadWorker(true)}
            colors={['#006491']}
          />
        }
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {worker.fullName?.charAt(0)?.toUpperCase() || 'W'}
            </Text>
          </View>

          <Text style={styles.name}>{worker.fullName}</Text>
          <Text style={styles.location}>
            {[worker.city, worker.state].filter(Boolean).join(', ') ||
              'Location not provided'}
          </Text>

          <View style={styles.badgeRow}>
            <Text
              style={[
                styles.badge,
                worker.status === 'suspended'
                  ? styles.redBadge
                  : styles.greenBadge,
              ]}
            >
              {worker.status}
            </Text>

            <Text
              style={[
                styles.badge,
                worker.verified ? styles.greenBadge : styles.orangeBadge,
              ]}
            >
              {worker.verified ? 'Verified' : 'Not verified'}
            </Text>
          </View>
        </View>

        <Section title="Contact information">
          <DetailRow label="Email" value={worker.email} />
          <DetailRow label="Phone" value={worker.phone} />
          <DetailRow label="Address" value={worker.address} />
          <DetailRow label="City" value={worker.city} />
          <DetailRow label="State" value={worker.state} />
          <DetailRow label="Pincode" value={worker.pincode} />
        </Section>

        <Section title="Professional information">
          <DetailRow
            label="Experience"
            value={`${worker.experienceYears || 0} years`}
          />
          <DetailRow label="Experience details" value={worker.experienceDetails} />
          <DetailRow label="Availability" value={worker.availability} />
          <DetailRow label="Biography" value={worker.bio} />

          <Text style={styles.subheading}>Skills</Text>
          <View style={styles.chipContainer}>
            {(worker.skills || []).length > 0 ? (
              worker.skills.map((skill, index) => (
                <Text key={`${skill}-${index}`} style={styles.chip}>
                  {skill}
                </Text>
              ))
            ) : (
              <Text style={styles.mutedText}>No skills listed.</Text>
            )}
          </View>

          <Text style={styles.subheading}>Service areas</Text>
          <Text style={styles.bodyText}>
            {worker.serviceAreas?.join(', ') || 'Not provided'}
          </Text>
        </Section>

        <Section title="Work statistics">
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {worker.stats?.totalApplications ??
                  Object.values(worker.applicationStats || {}).reduce(
                    (sum, value) => sum + value,
                    0,
                  )}
              </Text>
              <Text style={styles.statLabel}>Applications</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {worker.stats?.activeWork ?? 0}
              </Text>
              <Text style={styles.statLabel}>Active work</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {worker.stats?.completedWork ?? worker.completedJobs ?? 0}
              </Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>

          <DetailRow label="Rating" value={`${Number(worker.rating || 0).toFixed(1)} / 5`} />
          <DetailRow label="Reviews" value={worker.reviewCount} />
          <DetailRow label="Jobs completed" value={worker.completedJobs} />
        </Section>

        <Section title="Verification">
          <DetailRow
            label="Verification status"
            value={verification?.status || worker.verificationStatus}
          />
          <DetailRow
            label="Submitted"
            value={formatDate(
              verification?.submittedAt || worker.verificationSubmittedAt,
            )}
          />
          <DetailRow
            label="Reviewed"
            value={formatDate(
              verification?.reviewedAt || worker.verificationReviewedAt,
            )}
          />
          <DetailRow
            label="Completeness"
            value={
              verification?.completeness
                ? `${verification.completeness.percent}%`
                : 'Not available'
            }
          />
          <DetailRow
            label="Rejection reason"
            value={verification?.rejectionReason || worker.rejectionReason}
          />
          <DetailRow label="Review notes" value={verification?.notes} />

          <Text style={styles.subheading}>Submitted documents</Text>
          {verification?.documents?.length ? (
            verification.documents.map((document) => (
              <View key={document.id} style={styles.recordCard}>
                <Text style={styles.recordTitle}>{document.title}</Text>
                <Text style={styles.recordSubtitle}>{document.filename}</Text>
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

          <Text style={styles.subheading}>Verification history</Text>
          {verification?.history?.length ? (
            verification.history.map((event, index) => (
              <View key={`${event.event}-${index}`} style={styles.recordCard}>
                <Text style={styles.recordTitle}>{event.event}</Text>
                <Text style={styles.recordMeta}>Status: {event.status}</Text>
                <Text style={styles.recordMeta}>
                  Date: {formatDate(event.at)}
                </Text>
                {event.note ? (
                  <Text style={styles.recordSubtitle}>{event.note}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No verification history.</Text>
          )}
        </Section>

        <Section title="Applications">
          {worker.applications?.length ? (
            worker.applications.map((application) => (
              <View key={application.id} style={styles.recordCard}>
                <Text style={styles.recordTitle}>
                  {application.job?.title || 'Job'}
                </Text>
                <Text style={styles.recordSubtitle}>
                  {application.employer?.companyName || 'Employer'}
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

        <Section title="Work history">
          {worker.workHistory?.length ? (
            worker.workHistory.map((work) => (
              <View key={work.id} style={styles.recordCard}>
                <Text style={styles.recordTitle}>
                  {work.job?.title || 'Work record'}
                </Text>
                <Text style={styles.recordMeta}>
                  Status: {work.workStatus}
                </Text>
                <Text style={styles.recordMeta}>
                  Started: {formatDate(work.workStartedAt)}
                </Text>
                <Text style={styles.recordMeta}>
                  Completed: {formatDate(work.workCompletedAt)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No work history listed.</Text>
          )}
        </Section>

        <Section title="Trust and safety">
          <DetailRow label="Total reports" value={worker.reports?.total ?? 0} />
          <DetailRow label="Open reports" value={worker.reports?.open ?? 0} />
          <DetailRow
            label="Active strikes"
            value={worker.strikes?.activeCount ?? 0}
          />
          <DetailRow
            label="Review flag"
            value={worker.strikes?.reviewFlag ? 'Yes' : 'No'}
          />

          {worker.reports?.items?.map((report) => (
            <View key={report.id} style={styles.recordCard}>
              <Text style={styles.recordTitle}>{report.reference}</Text>
              <Text style={styles.recordMeta}>
                {report.category} · {report.status}
              </Text>
              <Text style={styles.recordMeta}>
                Submitted: {formatDate(report.submittedAt)}
              </Text>
            </View>
          ))}

          {worker.strikes?.items?.map((strike, index) => (
            <View key={`${strike.reportRef}-${index}`} style={styles.recordCard}>
              <Text style={styles.recordTitle}>{strike.reportRef}</Text>
              <Text style={styles.recordSubtitle}>{strike.reason}</Text>
              <Text style={styles.recordMeta}>
                Created: {formatDate(strike.createdAt)}
              </Text>
              <Text style={styles.recordMeta}>
                Expires: {formatDate(strike.expiresAt)}
              </Text>
            </View>
          ))}
        </Section>

        <Section title="Account information">
          <DetailRow label="Worker ID" value={worker.id} />
          <DetailRow label="Registered" value={formatDate(worker.registeredAt)} />
          <DetailRow label="Suspension reason" value={worker.suspensionReason} />
          <DetailRow label="Suspended at" value={formatDate(worker.suspendedAt)} />
          <DetailRow label="Suspended until" value={formatDate(worker.suspendedUntil)} />
        </Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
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
  backButton: {
    width: 38,
  },
  backText: {
    fontSize: 34,
    color: '#006491',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 7,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  refreshButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#E8F4F8',
    borderRadius: 8,
  },
  refreshText: {
    color: '#006491',
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingBottom: 45,
  },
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
  avatarText: {
    color: '#006491',
    fontSize: 27,
    fontWeight: '700',
  },
  name: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 12,
  },
  location: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
  },
  badge: {
    overflow: 'hidden',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  greenBadge: {
    color: '#166534',
    backgroundColor: '#DCFCE7',
  },
  redBadge: {
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
  },
  orangeBadge: {
    color: '#92400E',
    backgroundColor: '#FEF3C7',
  },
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
  detailLabel: {
    color: '#6B7280',
    fontSize: 11,
    marginBottom: 4,
  },
  detailValue: {
    color: '#111827',
    fontSize: 13,
    lineHeight: 19,
  },
  subheading: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 15,
    marginBottom: 9,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    color: '#075985',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    fontSize: 11,
  },
  bodyText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
  mutedText: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 9,
    padding: 12,
  },
  statValue: {
    color: '#006491',
    fontSize: 21,
    fontWeight: '700',
  },
  statLabel: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 4,
  },
  recordCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 9,
    padding: 12,
    marginBottom: 8,
  },
  recordTitle: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  recordSubtitle: {
    color: '#4B5563',
    fontSize: 12,
    marginTop: 4,
  },
  recordMeta: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 5,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    color: '#6B7280',
    marginTop: 12,
  },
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
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  backLink: {
    color: '#006491',
    marginTop: 16,
  },
});
