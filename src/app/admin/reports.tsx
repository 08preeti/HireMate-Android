
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

type ReportItem = {
  id: string;
  type: 'report' | 'appeal';
  reference: string;
  category: string;
  reporterName: string;
  reporterEmail: string;
  subjectType: string;
  subjectLabel: string;
  description: string;
  status: string;
  priority: string;
  dueAt?: string | null;
  isOverdue?: boolean;
  isEscalated?: boolean;
  submittedAt: string;
  assignedToName?: string;
  noteCount?: number;
};

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'open' },
  { label: 'Under review', value: 'under_review' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Rejected', value: 'rejected' },
];

const PRIORITY_FILTERS = [
  { label: 'All priorities', value: '' },
  { label: 'Critical', value: 'critical' },
  { label: 'High', value: 'high' },
  { label: 'Medium', value: 'medium' },
  { label: 'Low', value: 'low' },
];

const TYPE_FILTERS = [
  { label: 'All types', value: '' },
  { label: 'Reports', value: 'report' },
  { label: 'Appeals', value: 'appeal' },
];

export default function AdminReportsScreen() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [type, setType] = useState('');
  const [overdue, setOverdue] = useState(false);

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const result = await adminAuth.listAdminReports({
        page,
        limit: 15,
        search: search.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        type: type || undefined,
        overdue: overdue || undefined,
      });

      setReports(result.data || []);
      setPages(result.pagination?.totalPages || 1);
      setTotal(result.pagination?.total || 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load reports.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, priority, type, overdue]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const updateFilter = (
    setter: (value: string) => void,
    value: string,
  ) => {
    setter(value);
    setPage(1);
  };

  const formatDate = (value?: string | null) => {
    if (!value) return 'Not recorded';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Not recorded'
      : date.toLocaleDateString();
  };

  const priorityColor = (value: string) => {
    switch (value) {
      case 'critical':
        return '#B91C1C';
      case 'high':
        return '#C2410C';
      case 'medium':
        return '#B45309';
      default:
        return Colors.light.textSecondary;
    }
  };

  const statusColor = (value: string) => {
    switch (value) {
      case 'resolved':
        return '#15803D';
      case 'rejected':
        return '#B91C1C';
      case 'under_review':
        return '#B45309';
      default:
        return Colors.light.primary;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Reports & Appeals</Text>
        <Text style={styles.subtitle}>
          Review platform reports, appeals and moderation priorities.
        </Text>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            Matching reports and appeals
          </Text>
          <Text style={styles.summaryValue}>{total}</Text>
        </View>

        <TextInput
          style={styles.search}
          placeholder="Search reference, reporter or subject..."
          placeholderTextColor={Colors.light.textMuted}
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          returnKeyType="search"
        />

        <FilterGroup
          title="Report status"
          items={STATUS_FILTERS}
          selected={status}
          onSelect={(value) => updateFilter(setStatus, value)}
        />

        <FilterGroup
          title="Priority"
          items={PRIORITY_FILTERS}
          selected={priority}
          onSelect={(value) => updateFilter(setPriority, value)}
        />

        <FilterGroup
          title="Type"
          items={TYPE_FILTERS}
          selected={type}
          onSelect={(value) => updateFilter(setType, value)}
        />

        <Pressable
          style={styles.overdueToggle}
          onPress={() => {
            setOverdue((current) => !current);
            setPage(1);
          }}
        >
          <View
            style={[
              styles.checkbox,
              overdue && styles.checkboxActive,
            ]}
          >
            {overdue ? <Text style={styles.checkmark}>✓</Text> : null}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.overdueTitle}>Overdue reports only</Text>
            <Text style={styles.overdueSubtitle}>
              Show open reports past their review deadline.
            </Text>
          </View>
        </Pressable>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={Colors.light.primary}
            />
            <Text style={styles.muted}>Loading reports...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={loadReports}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : reports.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No reports found</Text>
            <Text style={styles.muted}>
              Try changing your filters or search term.
            </Text>
          </View>
        ) : (
          reports.map((report) => (
            <Pressable
              key={report.id}
              style={styles.reportCard}
              onPress={() => router.push(`/admin/reports/${report.id}`)}
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reference}>
                    {report.reference || 'Report'}
                  </Text>
                  <Text style={styles.category}>
                    {report.category || 'Uncategorised'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.priority,
                    { color: priorityColor(report.priority) },
                  ]}
                >
                  {(report.priority || 'low').toUpperCase()}
                </Text>
              </View>

              <View style={styles.badgeRow}>
                <Text
                  style={[
                    styles.badge,
                    {
                      color: statusColor(report.status),
                      backgroundColor: '#F1F5F9',
                    },
                  ]}
                >
                  {(report.status || 'open').replace(/_/g, ' ')}
                </Text>

                {report.type === 'appeal' ? (
                  <Text style={styles.appealBadge}>APPEAL</Text>
                ) : null}

                {report.isOverdue ? (
                  <Text style={styles.overdueBadge}>OVERDUE</Text>
                ) : null}

                {report.isEscalated ? (
                  <Text style={styles.escalatedBadge}>ESCALATED</Text>
                ) : null}
              </View>

              <Text style={styles.subjectLabel}>Reported subject</Text>
              <Text style={styles.subjectValue} numberOfLines={2}>
                {report.subjectLabel || report.subjectType || 'Not specified'}
              </Text>

              <Text style={styles.description} numberOfLines={3}>
                {report.description || 'No description provided.'}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.reporter}>
                Reporter: {report.reporterName || 'Unknown'}
              </Text>
              <Text style={styles.reporterEmail}>
                {report.reporterEmail || 'No email provided'}
              </Text>

              <View style={styles.cardBottom}>
                <Text style={styles.date}>
                  Submitted: {formatDate(report.submittedAt)}
                </Text>
                <Text style={styles.detailsLink}>Review →</Text>
              </View>

              {report.assignedToName ? (
                <Text style={styles.assigned}>
                  Assigned to: {report.assignedToName}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}

        {!loading && !error && pages > 1 ? (
          <View style={styles.pagination}>
            <Pressable
              disabled={page <= 1}
              onPress={() =>
                setPage((current) => Math.max(1, current - 1))
              }
              style={[
                styles.pageButton,
                page <= 1 && styles.disabledButton,
              ]}
            >
              <Text style={styles.pageButtonText}>Previous</Text>
            </Pressable>

            <Text style={styles.pageText}>
              Page {page} of {pages}
            </Text>

            <Pressable
              disabled={page >= pages}
              onPress={() =>
                setPage((current) => Math.min(pages, current + 1))
              }
              style={[
                styles.pageButton,
                page >= pages && styles.disabledButton,
              ]}
            >
              <Text style={styles.pageButtonText}>Next</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function FilterGroup({
  title,
  items,
  selected,
  onSelect,
}: {
  title: string;
  items: { label: string; value: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterHeading}>{title}</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {items.map((item) => {
          const active = selected === item.value;

          return (
            <Pressable
              key={item.value || 'all'}
              onPress={() => onSelect(item.value)}
              style={[
                styles.filterChip,
                active && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.filterTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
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
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 5,
    marginBottom: 18,
  },
  summaryCard: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 13,
    padding: 16,
    marginBottom: 14,
  },
  summaryLabel: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  summaryValue: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 5,
  },
  search: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.light.text,
    fontSize: 13,
  },
  filterGroup: {
    marginTop: 16,
  },
  filterHeading: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 3,
  },
  filterChip: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  filterChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  overdueToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 11,
    padding: 13,
    marginTop: 17,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  overdueTitle: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
  },
  overdueSubtitle: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 3,
  },
  reportCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 13,
    padding: 15,
    marginTop: 13,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  reference: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '800',
  },
  category: {
    color: Colors.light.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  priority: {
    fontSize: 10,
    fontWeight: '900',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  badge: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'capitalize',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    overflow: 'hidden',
  },
  appealBadge: {
    color: '#6D28D9',
    backgroundColor: '#F3E8FF',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    overflow: 'hidden',
  },
  overdueBadge: {
    color: '#B91C1C',
    backgroundColor: '#FEE2E2',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    overflow: 'hidden',
  },
  escalatedBadge: {
    color: '#9A3412',
    backgroundColor: '#FFEDD5',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    overflow: 'hidden',
  },
  subjectLabel: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 13,
  },
  subjectValue: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 9,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 12,
  },
  reporter: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '700',
  },
  reporterEmail: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 3,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 13,
  },
  date: {
    color: Colors.light.textMuted,
    fontSize: 10,
  },
  detailsLink: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  assigned: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 9,
  },
  center: {
    alignItems: 'center',
    padding: 30,
    gap: 10,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  emptyCard: {
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 22,
    alignItems: 'center',
    marginTop: 18,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 7,
  },
  error: {
    color: '#B91C1C',
    fontSize: 12,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
  },
  pageButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  pageButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.4,
  },
  pageText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
});
