import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { adminAuth, type WorkRecord } from '../../services/adminAuth';

const PAGE_SIZE = 15;

type TimelineEntry = {
  label: string;
  at: string;
  actor: string;
  detail?: string | null;
};

export default function AdminWorkScreen() {
  const [records, setRecords] = useState<WorkRecord[]>([]);
  const [selected, setSelected] = useState<WorkRecord | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState('');

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const result = await adminAuth.listWorkRecords({
        page,
        limit: PAGE_SIZE,
        search: search.trim(),
        status,
      });

      setRecords(result.data);
      setPages(result.pagination.pages);
      setTotal(result.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load work records.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const openRecord = async (record: WorkRecord) => {
    try {
      setDetailsLoading(true);
      setError('');

      const result = await adminAuth.getWorkRecord(record.id);
      setSelected(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load work details.',
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const filterStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <Text style={styles.heading}>Work Management</Text>
        <Text style={styles.subtitle}>
          Monitor work engagements and their progress.
        </Text>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>Total work records</Text>
          <Text style={styles.summaryValue}>
            {total.toLocaleString()}
          </Text>
        </View>

        <TextInput
          style={styles.search}
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search worker, employer or job..."
          placeholderTextColor={Colors.light.textMuted}
        />

        <Text style={styles.filterLabel}>Work status</Text>

        <View style={styles.filters}>
          {[
            ['All', ''],
            ['Active', 'active'],
            ['Completed', 'completed'],
            ['Cancelled', 'cancelled'],
          ].map(([label, value]) => (
            <Pressable
              key={value || 'all'}
              onPress={() => filterStatus(value)}
              style={[
                styles.filter,
                status === value && styles.filterActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  status === value && styles.filterTextActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={Colors.light.primary}
            style={{ marginTop: 30 }}
          />
        ) : error ? (
          <View style={styles.empty}>
            <Text style={styles.error}>{error}</Text>
            <Pressable onPress={loadRecords}>
              <Text style={styles.retry}>Try again</Text>
            </Pressable>
          </View>
        ) : records.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              No work records found
            </Text>
            <Text style={styles.muted}>
              Records appear here when work has started.
            </Text>
          </View>
        ) : (
          records.map((record) => (
            <Pressable
              key={record.id}
              style={styles.card}
              onPress={() => void openRecord(record)}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.workerName}>
                  {record.worker?.fullName || 'Worker'}
                </Text>
                <StatusPill status={record.workStatus} />
              </View>

              <Text style={styles.jobTitle}>
                {record.job?.title || 'Job unavailable'}
              </Text>

              <Text style={styles.employer}>
                {record.employer?.companyName || 'Unknown employer'}
              </Text>

              <View style={styles.cardFooter}>
                <Text style={styles.muted}>
                  Started: {formatDate(record.workStartedAt)}
                </Text>
                <Text style={styles.openDetails}>
                  View details →
                </Text>
              </View>
            </Pressable>
          ))
        )}

        <View style={styles.pagination}>
          <Pressable
            disabled={page <= 1 || loading}
            onPress={() =>
              setPage((value) => Math.max(1, value - 1))
            }
            style={[
              styles.pageButton,
              (page <= 1 || loading) && styles.disabled,
            ]}
          >
            <Text style={styles.pageText}>Previous</Text>
          </Pressable>

          <Text style={styles.pageInfo}>
            {page} / {Math.max(1, pages)}
          </Text>

          <Pressable
            disabled={page >= pages || loading}
            onPress={() =>
              setPage((value) => Math.min(pages, value + 1))
            }
            style={[
              styles.pageButton,
              (page >= pages || loading) && styles.disabled,
            ]}
          >
            <Text style={styles.pageText}>Next</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={!!selected || detailsLoading}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!detailsLoading) {
            setSelected(null);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Work details</Text>

              <Pressable
                disabled={detailsLoading}
                onPress={() => setSelected(null)}
              >
                <Text style={styles.close}>✕</Text>
              </Pressable>
            </View>

            {detailsLoading ? (
              <ActivityIndicator
                size="large"
                color={Colors.light.primary}
                style={{ marginVertical: 35 }}
              />
            ) : selected ? (
              <ScrollView>
                <StatusPill status={selected.workStatus} />

                <Detail
                  label="Worker"
                  value={selected.worker?.fullName}
                />
                <Detail
                  label="Worker phone"
                  value={selected.worker?.phone}
                />
                <Detail
                  label="Employer"
                  value={selected.employer?.companyName}
                />
                <Detail
                  label="Job"
                  value={selected.job?.title}
                />
                <Detail
                  label="Location"
                  value={selected.job?.location}
                />
                <Detail
                  label="Started"
                  value={formatDate(selected.workStartedAt)}
                />
                <Detail
                  label="Completed"
                  value={formatDate(selected.workCompletedAt)}
                />
                <Detail
                  label="Cancelled"
                  value={formatDate(selected.workCancelledAt)}
                />
                <Detail
                  label="Worker rating"
                  value={
                    selected.workerRating
                      ? `${selected.workerRating}/5`
                      : 'Not rated'
                  }
                />

                {selected.workerReview ? (
                  <Detail
                    label="Worker review"
                    value={selected.workerReview}
                  />
                ) : null}

                {selected.workNotes ? (
                  <Detail
                    label="Work notes"
                    value={selected.workNotes}
                  />
                ) : null}

                <Text style={styles.sectionTitle}>
                  Work timeline
                </Text>

                {selected.timeline?.length ? (
                  selected.timeline.map(
                    (entry: TimelineEntry, index: number) => (
                      <View
                        key={`${entry.label}-${index}`}
                        style={styles.timelineItem}
                      >
                        <View style={styles.timelineDot} />

                        <View style={{ flex: 1 }}>
                          <Text style={styles.timelineTitle}>
                            {entry.label}
                          </Text>

                          <Text style={styles.timelineMeta}>
                            {formatDate(entry.at)} · {entry.actor}
                          </Text>

                          {entry.detail ? (
                            <Text style={styles.timelineDetail}>
                              {entry.detail}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    ),
                  )
                ) : (
                  <Text style={styles.muted}>
                    No timeline entries recorded.
                  </Text>
                )}

                <Text style={styles.readOnly}>
                  This is a read-only record. Work status is managed
                  through the worker and employer workflows.
                </Text>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function formatDate(value?: string | null): string {
  if (!value) return '—';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString();
}

function StatusPill({ status }: { status: string }) {
  return (
    <View style={styles.statusPill}>
      <Text style={styles.statusText}>
        {status.replace(/_/g, ' ')}
      </Text>
    </View>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 23,
    fontWeight: '900',
    marginTop: 20,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 16,
  },
  summary: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 11,
    padding: 15,
    marginBottom: 12,
  },
  summaryLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
  },
  summaryValue: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 5,
  },
  search: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 12,
    color: Colors.light.text,
    fontSize: 11,
  },
  filterLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 7,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filter: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 11,
    padding: 13,
    marginTop: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  workerName: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '900',
    flex: 1,
  },
  statusPill: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginVertical: 5,
  },
  statusText: {
    color: Colors.light.primary,
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  jobTitle: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 7,
  },
  employer: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 11,
    paddingTop: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 9,
  },
  openDetails: {
    color: Colors.light.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  empty: {
    backgroundColor: Colors.light.white,
    padding: 22,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 15,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  error: {
    color: '#B91C1C',
    fontSize: 11,
    textAlign: 'center',
  },
  retry: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 10,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  pageButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  pageText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  pageInfo: {
    color: Colors.light.textSecondary,
    fontSize: 10,
  },
  disabled: {
    opacity: 0.4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: Colors.light.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 17,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    color: Colors.light.text,
    fontSize: 17,
    fontWeight: '900',
  },
  close: {
    color: Colors.light.textSecondary,
    fontSize: 20,
    padding: 5,
  },
  detail: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    paddingVertical: 10,
  },
  detailLabel: {
    color: Colors.light.textMuted,
    fontSize: 9,
  },
  detailValue: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 18,
    marginBottom: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
    marginTop: 4,
  },
  timelineTitle: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
  },
  timelineMeta: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 3,
  },
  timelineDetail: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 4,
    lineHeight: 15,
  },
  readOnly: {
    color: Colors.light.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 18,
    marginBottom: 15,
  },
});