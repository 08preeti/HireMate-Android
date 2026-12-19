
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

type ReportDetails = {
  id: string;
  type: 'report' | 'appeal';
  reference: string;
  category: string;
  reporterType: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone?: string;
  subjectType: string;
  subjectId: string;
  subjectLabel: string;
  description: string;
  attachments: { id?: string; name: string; url: string }[];
  status: string;
  priority: string;
  dueAt?: string | null;
  isOverdue?: boolean;
  isEscalated?: boolean;
  escalatedAt?: string | null;
  escalatedByName?: string;
  escalationReason?: string;
  isDisclosed?: boolean;
  submittedAt: string;
  resolvedAt?: string | null;
  resolution?: string;
  outcome?: string;
  assignedToName?: string;
  noteCount?: number;
  notes?: {
    note: string;
    authorName: string;
    createdAt: string;
  }[];
  timeline?: {
    event?: string;
    label?: string;
    detail?: string;
    at?: string;
    actor?: string;
  }[];
  flags?: {
    type: string;
    detail?: string;
    at?: string;
  }[];
  appeal?: {
    kind?: string;
    accountType: string;
    accountId: string;
    sourceReportRef?: string;
    decision?: string | null;
    decisionNote?: string;
    decidedAt?: string | null;
  };
  subject?: {
    account?: {
      id: string;
      type: string;
      name: string;
      phone?: string;
      email?: string;
      location?: string;
      status?: string;
      suspensionReason?: string;
      suspendedAt?: string | null;
      suspendedUntil?: string | null;
      strikeCount?: number;
      rating?: number;
      completedJobs?: number;
      profilePath?: string;
    } | null;
    job?: {
      id: string;
      title: string;
      moderationStatus: string;
      lifecycleStatus: string;
      profilePath?: string;
    } | null;
    history?: {
      id: string;
      reference: string;
      status: string;
      category: string;
      submittedAt: string;
    }[];
    totalOtherReports?: number;
  };
};

export default function AdminReportDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [report, setReport] = useState<ReportDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [note, setNote] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [resolution, setResolution] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const loadReport = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError('');

      const result = await adminAuth.getAdminReport(id);
      setReport(result.data as ReportDetails);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load report details.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const formatDate = (value?: string | null) => {
    if (!value) return 'Not recorded';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Not recorded'
      : date.toLocaleString();
  };

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
  ) => {
    try {
      setSaving(true);
      await action();
      Alert.alert('Success', successMessage);
      await loadReport();
    } catch (err) {
      Alert.alert(
        'Action failed',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const addNote = async () => {
    if (!id || note.trim().length < 2) {
      Alert.alert('Note required', 'Enter at least 2 characters.');
      return;
    }

    await runAction(
      () => adminAuth.addAdminReportNote(id, note.trim()),
      'Internal note added.',
    );
    setNote('');
  };

  const assignToMe = async () => {
    if (!id) return;

    await runAction(
      () => adminAuth.assignAdminReport(id),
      'Report assigned to you.',
    );
  };

  const escalate = async () => {
    if (!id) return;

    await runAction(
      () => adminAuth.escalateAdminReport(
        id,
        escalationReason.trim(),
      ),
      'Report escalated.',
    );
    setEscalationReason('');
  };

  const updateStatus = async (
    status: 'under_review' | 'resolved' | 'rejected',
  ) => {
    if (!id || !report || report.type === 'appeal') return;

    if (status === 'resolved' && resolution.trim().length < 5) {
      Alert.alert(
        'Resolution required',
        'Enter a resolution summary of at least 5 characters.',
      );
      return;
    }

    if (status === 'rejected' && statusNote.trim().length < 5) {
      Alert.alert(
        'Reason required',
        'Enter a rejection reason of at least 5 characters.',
      );
      return;
    }

    if (
      (status === 'resolved' || status === 'rejected') &&
      !statusNote.trim()
    ) {
      Alert.alert(
        'Outcome message required',
        'Enter an outcome message for the reporter.',
      );
      return;
    }

    await runAction(
      () =>
        adminAuth.updateAdminReportStatus(id, {
          status,
          note: statusNote.trim(),
          resolution: resolution.trim(),
          ...(status === 'resolved' || status === 'rejected'
            ? {
                reporterMessage: statusNote.trim(),
                ...(report.isDisclosed
                  ? { subjectMessage: statusNote.trim() }
                  : {}),
              }
            : {}),
        }),
      'Report status updated.',
    );

    setStatusNote('');
    setResolution('');
  };

  const decideAppeal = (decision: 'approve' | 'deny') => {
    if (!id) return;

    Alert.alert(
      'Confirm appeal decision',
      decision === 'approve'
        ? 'Approve this appeal? This may reactivate the affected account.'
        : 'Deny this appeal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: decision === 'approve' ? 'Approve' : 'Deny',
          style: decision === 'deny' ? 'destructive' : 'default',
          onPress: () => {
            void runAction(
              () =>
                adminAuth.decideAdminAppeal(id, {
                  decision,
                  message: statusNote.trim(),
                }),
              `Appeal ${decision === 'approve' ? 'approved' : 'denied'}.`,
            );
            setStatusNote('');
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading report...</Text>
      </View>
    );
  }

  if (error || !report) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {error || 'Report not found.'}
        </Text>
        <Pressable style={styles.primaryButton} onPress={loadReport}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Back to Reports</Text>
        </Pressable>
      </View>
    );
  }

  const closed = ['resolved', 'rejected'].includes(report.status);
  const isAppeal = report.type === 'appeal';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back to Reports</Text>
        </Pressable>

        <Text style={styles.heading}>{report.reference}</Text>

        <View style={styles.badgeRow}>
          <Badge text={report.type} />
          <Badge text={report.status} />
          <Badge text={report.priority} />
          {report.isOverdue ? <Badge text="OVERDUE" danger /> : null}
          {report.isEscalated ? <Badge text="ESCALATED" danger /> : null}
        </View>

        <Text style={styles.subtitle}>
          {report.category} · Submitted {formatDate(report.submittedAt)}
        </Text>

        <Section title="Report information">
          <Info label="Reference" value={report.reference} />
          <Info label="Category" value={report.category} />
          <Info label="Type" value={report.type} />
          <Info label="Status" value={report.status} />
          <Info label="Priority" value={report.priority} />
          <Info label="Review deadline" value={formatDate(report.dueAt)} />
          <Info label="Assigned to" value={report.assignedToName || 'Unassigned'} />
          <Info label="Disclosed to subject" value={report.isDisclosed ? 'Yes' : 'No'} />
          <Info label="Resolved at" value={formatDate(report.resolvedAt)} />

          <Text style={styles.subheading}>Description</Text>
          <Text style={styles.bodyText}>
            {report.description || 'No description provided.'}
          </Text>
        </Section>

        <Section title="Reporter information">
          <Info label="Name" value={report.reporterName} />
          <Info label="Email" value={report.reporterEmail} />
          <Info label="Phone" value={report.reporterPhone} />
          <Info label="Account type" value={report.reporterType} />
        </Section>

        <Section title="Reported subject">
          <Info label="Subject type" value={report.subjectType} />
          <Info label="Subject" value={report.subjectLabel} />

          {report.subject?.account ? (
            <>
              <View style={styles.separator} />
              <Text style={styles.subheading}>Account</Text>
              <Info label="Name" value={report.subject.account.name} />
              <Info label="Account type" value={report.subject.account.type} />
              <Info label="Email" value={report.subject.account.email} />
              <Info label="Phone" value={report.subject.account.phone} />
              <Info label="Location" value={report.subject.account.location} />
              <Info label="Account status" value={report.subject.account.status} />
              <Info label="Suspension reason" value={report.subject.account.suspensionReason} />
              <Info label="Other reports" value={report.subject.totalOtherReports} />

              {report.subject.account.profilePath ? (
                <Pressable
                  onPress={() =>
                    router.push(
                      report.subject!.account!.type === 'worker'
                        ? `/admin/workers/${report.subject!.account!.id}`
                        : `/admin/employers/${report.subject!.account!.id}`,
                    )
                  }
                >
                  <Text style={styles.link}>Open account profile →</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}

          {report.subject?.job ? (
            <>
              <View style={styles.separator} />
              <Text style={styles.subheading}>Reported job</Text>
              <Info label="Title" value={report.subject.job.title} />
              <Info label="Moderation" value={report.subject.job.moderationStatus} />
              <Info label="Lifecycle" value={report.subject.job.lifecycleStatus} />
              <Pressable
                onPress={() =>
                  router.push(`/admin/jobs/${report.subject!.job!.id}`)
                }
              >
                <Text style={styles.link}>Open job details →</Text>
              </Pressable>
            </>
          ) : null}
        </Section>

        <Section title="Evidence">
          {report.attachments?.length ? (
            report.attachments.map((item, index) => (
              <View key={`${item.id || item.name}-${index}`} style={styles.evidenceItem}>
                <Text style={styles.evidenceName}>
                  {item.name || `Evidence ${index + 1}`}
                </Text>
                <Text style={styles.muted}>
                  Evidence is available through the secured Admin portal.
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No evidence attached.</Text>
          )}
        </Section>

        {report.appeal ? (
          <Section title="Appeal information">
            <Info label="Appeal kind" value={report.appeal.kind} />
            <Info label="Account type" value={report.appeal.accountType} />
            <Info label="Source report" value={report.appeal.sourceReportRef} />
            <Info label="Decision" value={report.appeal.decision || 'Pending'} />
            <Info label="Decision date" value={formatDate(report.appeal.decidedAt)} />
            <Info label="Decision note" value={report.appeal.decisionNote} />
          </Section>
        ) : null}

        {report.flags?.length ? (
          <Section title="Admin review flags">
            {report.flags.map((flag, index) => (
              <View key={`${flag.type}-${index}`} style={styles.flagItem}>
                <Text style={styles.flagTitle}>
                  {flag.type.replace(/_/g, ' ')}
                </Text>
                <Text style={styles.bodyText}>{flag.detail || 'No additional details.'}</Text>
              </View>
            ))}
          </Section>
        ) : null}

        {report.subject?.history?.length ? (
          <Section title="Related report history">
            {report.subject.history.map((item) => (
              <View key={item.id} style={styles.historyItem}>
                <Text style={styles.itemTitle}>{item.reference}</Text>
                <Info label="Category" value={item.category} />
                <Info label="Status" value={item.status} />
                <Info label="Submitted" value={formatDate(item.submittedAt)} />
              </View>
            ))}
          </Section>
        ) : null}

        <Section title="Timeline">
          {report.timeline?.length ? (
            report.timeline.map((item, index) => (
              <View key={index} style={styles.timelineItem}>
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>
                    {item.label || item.event || 'Report update'}
                  </Text>
                  <Text style={styles.muted}>{formatDate(item.at)}</Text>
                  {item.actor ? (
                    <Text style={styles.muted}>By: {item.actor}</Text>
                  ) : null}
                  {item.detail ? (
                    <Text style={styles.bodyText}>{item.detail}</Text>
                  ) : null}
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No timeline available.</Text>
          )}
        </Section>

        <Section title="Internal notes">
          {report.notes?.length ? (
            report.notes.map((item, index) => (
              <View key={index} style={styles.noteItem}>
                <Text style={styles.itemTitle}>
                  {item.authorName || 'Admin'}
                </Text>
                <Text style={styles.muted}>{formatDate(item.createdAt)}</Text>
                <Text style={styles.bodyText}>{item.note}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No internal notes.</Text>
          )}

          <TextInput
            style={styles.textArea}
            value={note}
            onChangeText={setNote}
            placeholder="Add an internal note..."
            placeholderTextColor={Colors.light.textMuted}
            multiline
          />

          <ActionButton
            title="Add internal note"
            disabled={saving || note.trim().length < 2}
            onPress={addNote}
          />
        </Section>

        {!closed ? (
          <Section title="Administrative actions">
            <ActionButton
              title="Assign report to me"
              disabled={saving}
              onPress={assignToMe}
            />

            {!isAppeal && !report.isEscalated ? (
              <>
                <TextInput
                  style={styles.input}
                  value={escalationReason}
                  onChangeText={setEscalationReason}
                  placeholder="Escalation reason (optional)"
                  placeholderTextColor={Colors.light.textMuted}
                />
                <ActionButton
                  title="Escalate report"
                  disabled={saving}
                  onPress={escalate}
                />
              </>
            ) : null}

            <Text style={styles.subheading}>
              {isAppeal ? 'Appeal decision message' : 'Status update'}
            </Text>

            <TextInput
              style={styles.textArea}
              value={statusNote}
              onChangeText={setStatusNote}
              placeholder={
                isAppeal
                  ? 'Explain the appeal decision...'
                  : 'Add a reason or outcome message...'
              }
              placeholderTextColor={Colors.light.textMuted}
              multiline
            />

            {!isAppeal ? (
              <>
                <TextInput
                  style={styles.textArea}
                  value={resolution}
                  onChangeText={setResolution}
                  placeholder="Resolution summary (required when resolving)"
                  placeholderTextColor={Colors.light.textMuted}
                  multiline
                />

                <ActionButton
                  title="Mark under review"
                  disabled={saving}
                  onPress={() => updateStatus('under_review')}
                />
                <ActionButton
                  title="Resolve report"
                  disabled={saving}
                  onPress={() => updateStatus('resolved')}
                />
                <ActionButton
                  title="Reject report"
                  disabled={saving}
                  danger
                  onPress={() => updateStatus('rejected')}
                />
              </>
            ) : (
              <>
                <ActionButton
                  title="Approve appeal"
                  disabled={saving}
                  onPress={() => decideAppeal('approve')}
                />
                <ActionButton
                  title="Deny appeal"
                  disabled={saving}
                  danger
                  onPress={() => decideAppeal('deny')}
                />
              </>
            )}
          </Section>
        ) : (
          <View style={styles.closedCard}>
            <Text style={styles.closedTitle}>This report is closed</Text>
            <Text style={styles.muted}>
              Standard status changes are no longer available.
            </Text>
          </View>
        )}

        <Pressable style={styles.refreshButton} onPress={loadReport}>
          <Text style={styles.refreshText}>Refresh report</Text>
        </Pressable>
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

function Badge({
  text,
  danger = false,
}: {
  text: string;
  danger?: boolean;
}) {
  return (
    <View style={[styles.badge, danger && styles.dangerBadge]}>
      <Text style={[styles.badgeText, danger && styles.dangerBadgeText]}>
        {text.replace(/_/g, ' ')}
      </Text>
    </View>
  );
}

function ActionButton({
  title,
  onPress,
  disabled,
  danger = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.actionButton,
        danger && styles.dangerButton,
        disabled && styles.disabledButton,
      ]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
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
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    padding: 25,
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
    fontSize: 11,
    marginTop: 10,
    marginBottom: 15,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  badge: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  badgeText: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  dangerBadge: {
    backgroundColor: '#FEE2E2',
  },
  dangerBadgeText: {
    color: '#B91C1C',
  },
  section: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 13,
    padding: 15,
    marginTop: 14,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  infoRow: {
    paddingVertical: 6,
  },
  infoLabel: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginBottom: 3,
  },
  infoValue: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '600',
  },
  subheading: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 7,
  },
  bodyText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  input: {
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 12,
    color: Colors.light.text,
    fontSize: 12,
    marginTop: 10,
  },
  textArea: {
    minHeight: 85,
    textAlignVertical: 'top',
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 12,
    color: Colors.light.text,
    fontSize: 12,
    marginTop: 10,
  },
  actionButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 9,
    padding: 13,
    alignItems: 'center',
    marginTop: 10,
  },
  dangerButton: {
    backgroundColor: '#B91C1C',
  },
  disabledButton: {
    opacity: 0.45,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  evidenceItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  evidenceName: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
  },
  flagItem: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  flagTitle: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  historyItem: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    paddingVertical: 10,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
    marginTop: 4,
  },
  itemTitle: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
  },
  noteItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 12,
  },
  closedCard: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 12,
    padding: 16,
    marginTop: 15,
  },
  closedTitle: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },
  refreshButton: {
    alignItems: 'center',
    padding: 14,
    marginTop: 10,
  },
  refreshText: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
  link: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 11,
    marginTop: 4,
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
});
