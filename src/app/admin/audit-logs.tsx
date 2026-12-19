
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
import { adminAuth } from '../../services/adminAuth';

type AuditType = 'action' | 'view' | 'export';

type AuditLog = {
  id: string;
  adminId?: string;
  actorName: string;
  actorEmail: string;
  action: string;
  module: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  type?: AuditType;
  details?: Record<string, unknown>;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ip: string;
  userAgent: string;
  occurredAt: string;
};

type AuditOptions = {
  types: AuditType[];
  modules: string[];
  actions: string[];
  admins: { id: string; name: string; email: string }[];
};

const EVENT_TYPES: { label: string; value: string }[] = [
  { label: 'All events', value: '' },
  { label: 'Changes', value: 'action' },
  { label: 'Views', value: 'view' },
  { label: 'Exports', value: 'export' },
];

export default function AdminAuditLogsScreen() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [options, setOptions] = useState<AuditOptions>({
    types: ['action', 'view', 'export'],
    modules: [],
    actions: [],
    admins: [],
  });

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [module, setModule] = useState('');
  const [action, setAction] = useState('');
  const [adminId, setAdminId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [detail, setDetail] = useState<AuditLog | null>(null);

  const loadOptions = useCallback(async () => {
    try {
      const response = await adminAuth.getAuditOptions();
      setOptions(response.data);
    } catch {
      // Filters still work with the available default event types.
    }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.listAuditLogs({
        page,
        limit: 25,
        search: search.trim(),
        type,
        module,
        action,
        adminId,
        from,
        to,
      });

      setLogs(response.data || []);
      setPages(response.pagination?.pages || 1);
      setTotal(response.pagination?.total || 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load audit logs.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, type, module, action, adminId, from, to]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const openDetail = async (item: AuditLog) => {
    setDetail(item);
    setDetailLoading(true);

    try {
      const response = await adminAuth.getAuditLog(item.id);
      setDetail(response.data);
    } catch {
      // Keep the list record visible if detail loading fails.
    } finally {
      setDetailLoading(false);
    }
  };

  const updateFilter = (
    setter: (value: string) => void,
    value: string,
  ) => {
    setter(value);
    setPage(1);
  };

  const formatDate = (value?: string) => {
    if (!value) return '—';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? '—'
      : date.toLocaleString();
  };

  const clearFilters = () => {
    setSearch('');
    setType('');
    setModule('');
    setAction('');
    setAdminId('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <Text style={styles.heading}>Audit Logs</Text>
        <Text style={styles.subtitle}>
          Review administrator changes, record views and exports.
          Audit records are read-only.
        </Text>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Matching records</Text>
          <Text style={styles.summaryValue}>{total}</Text>
          <Text style={styles.summaryHint}>
            25 records per page
          </Text>
        </View>

        <View style={styles.filterCard}>
          <Text style={styles.sectionTitle}>Search records</Text>

          <TextInput
            style={styles.input}
            value={search}
            onChangeText={(value) => updateFilter(setSearch, value)}
            placeholder="Actor, action, target or IP"
            placeholderTextColor={Colors.light.textMuted}
          />

          <FilterPicker
            label="Event type"
            value={type}
            options={EVENT_TYPES}
            onChange={(value) => updateFilter(setType, value)}
          />

          <FilterPicker
            label="Module"
            value={module}
            options={[
              { label: 'All modules', value: '' },
              ...options.modules.map((item) => ({
                label: titleCase(item),
                value: item,
              })),
            ]}
            onChange={(value) => updateFilter(setModule, value)}
          />

          <FilterPicker
            label="Action"
            value={action}
            options={[
              { label: 'All actions', value: '' },
              ...options.actions.map((item) => ({
                label: titleCase(item),
                value: item,
              })),
            ]}
            onChange={(value) => updateFilter(setAction, value)}
          />

          <FilterPicker
            label="Administrator"
            value={adminId}
            options={[
              { label: 'All administrators', value: '' },
              ...options.admins.map((item) => ({
                label: item.name || item.email,
                value: item.id,
              })),
            ]}
            onChange={(value) => updateFilter(setAdminId, value)}
          />

          <Text style={styles.label}>Date range</Text>

          <TextInput
            style={styles.input}
            value={from}
            onChangeText={(value) => updateFilter(setFrom, value)}
            placeholder="From: YYYY-MM-DD"
            placeholderTextColor={Colors.light.textMuted}
          />

          <TextInput
            style={styles.input}
            value={to}
            onChangeText={(value) => updateFilter(setTo, value)}
            placeholder="To: YYYY-MM-DD"
            placeholderTextColor={Colors.light.textMuted}
          />

          <View style={styles.filterActions}>
            <Pressable style={styles.clearButton} onPress={clearFilters}>
              <Text style={styles.clearText}>Clear filters</Text>
            </Pressable>

            <Pressable
              style={styles.applyButton}
              onPress={() => {
                setPage(1);
                void loadLogs();
              }}
            >
              <Text style={styles.applyText}>Apply filters</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Activity history</Text>
          <Pressable onPress={() => void loadLogs()}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator
              size="large"
              color={Colors.light.primary}
            />
            <Text style={styles.muted}>Loading audit records...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.applyButton} onPress={loadLogs}>
              <Text style={styles.applyText}>Retry</Text>
            </Pressable>
          </View>
        ) : logs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No records found</Text>
            <Text style={styles.muted}>
              Try changing your search or filters.
            </Text>
          </View>
        ) : (
          logs.map((item) => (
            <Pressable
              key={item.id}
              style={styles.logCard}
              onPress={() => void openDetail(item)}
            >
              <View style={styles.logTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionText}>
                    {titleCase(item.action)}
                  </Text>
                  <Text style={styles.moduleText}>
                    {titleCase(item.module)}
                  </Text>
                </View>

                <EventBadge type={item.type || 'action'} />
              </View>

              <View style={styles.logDivider} />

              <DetailLine
                label="Administrator"
                value={item.actorName || 'System'}
              />

              <DetailLine
                label="Target"
                value={item.targetLabel || item.targetType || '—'}
              />

              <DetailLine
                label="IP address"
                value={item.ip || '—'}
              />

              <Text style={styles.dateText}>
                {formatDate(item.occurredAt)}
              </Text>

              <Text style={styles.openDetail}>View record details →</Text>
            </Pressable>
          ))
        )}

        {!loading && pages > 1 ? (
          <View style={styles.pagination}>
            <Pressable
              disabled={page <= 1}
              onPress={() => setPage((value) => Math.max(1, value - 1))}
              style={[
                styles.pageButton,
                page <= 1 && styles.disabled,
              ]}
            >
              <Text style={styles.pageText}>Previous</Text>
            </Pressable>

            <Text style={styles.pageInfo}>
              {page} / {pages}
            </Text>

            <Pressable
              disabled={page >= pages}
              onPress={() => setPage((value) => Math.min(pages, value + 1))}
              style={[
                styles.pageButton,
                page >= pages && styles.disabled,
              ]}
            >
              <Text style={styles.pageText}>Next</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <Modal
        visible={Boolean(detail)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDetail(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Audit record</Text>
            <Pressable onPress={() => setDetail(null)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          {!detail ? null : detailLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator
                size="large"
                color={Colors.light.primary}
              />
              <Text style={styles.muted}>Loading record...</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.modalContent}>
              <View style={styles.badgeRow}>
                <EventBadge type={detail.type || 'action'} />
                <Text style={styles.moduleText}>
                  {titleCase(detail.module)}
                </Text>
              </View>

              <Text style={styles.detailHeading}>
                {titleCase(detail.action)}
              </Text>

              <DetailLine
                label="Administrator"
                value={detail.actorName || 'System'}
              />
              <DetailLine
                label="Email"
                value={detail.actorEmail || '—'}
              />
              <DetailLine
                label="Target type"
                value={detail.targetType || '—'}
              />
              <DetailLine
                label="Target name"
                value={detail.targetLabel || '—'}
              />
              <DetailLine
                label="Target ID"
                value={detail.targetId || '—'}
              />
              <DetailLine
                label="IP address"
                value={detail.ip || '—'}
              />
              <DetailLine
                label="Occurred"
                value={formatDate(detail.occurredAt)}
              />

              {detail.userAgent ? (
                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>User agent</Text>
                  <Text style={styles.longValue}>
                    {detail.userAgent}
                  </Text>
                </View>
              ) : null}

              <JsonSection
                title="Before"
                value={detail.before}
              />

              <JsonSection
                title="After"
                value={detail.after}
              />

              <JsonSection
                title="Additional details"
                value={detail.details}
              />

              <View style={styles.readOnlyNotice}>
                <Text style={styles.readOnlyText}>
                  This is an immutable audit record. It cannot be edited
                  or deleted from the admin app.
                </Text>
              </View>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

function titleCase(value: string) {
  return value
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function FilterPicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  const selected =
    options.find((item) => item.value === value)?.label || 'Select';

  return (
    <View style={styles.filterPicker}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        style={styles.selectButton}
        onPress={() => setVisible(true)}
      >
        <Text style={styles.selectText}>{selected}</Text>
        <Text style={styles.selectArrow}>⌄</Text>
      </Pressable>

      <Modal
        transparent
        visible={visible}
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <Pressable
          style={styles.pickerBackdrop}
          onPress={() => setVisible(false)}
        >
          <View style={styles.pickerPanel}>
            <Text style={styles.pickerTitle}>{label}</Text>

            <ScrollView style={{ maxHeight: 350 }}>
              {options.map((item) => (
                <Pressable
                  key={item.value}
                  style={styles.pickerOption}
                  onPress={() => {
                    onChange(item.value);
                    setVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      item.value === value && styles.selectedOption,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {item.value === value ? (
                    <Text style={styles.selectedOption}>✓</Text>
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function EventBadge({ type }: { type: AuditType }) {
  const color =
    type === 'export'
      ? '#B45309'
      : type === 'view'
        ? '#64748B'
        : '#0369A1';

  return (
    <View style={[styles.eventBadge, { borderColor: color }]}>
      <Text style={[styles.eventBadgeText, { color }]}>
        {type === 'action'
          ? 'Changes'
          : type === 'view'
            ? 'Views'
            : 'Exports'}
      </Text>
    </View>
  );
}

function DetailLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailLine}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function JsonSection({
  title,
  value,
}: {
  title: string;
  value?: Record<string, unknown>;
}) {
  const hasValue = Boolean(value && Object.keys(value).length > 0);

  return (
    <View style={styles.detailSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.jsonBox}>
        <Text style={styles.jsonText}>
          {hasValue
            ? JSON.stringify(value, null, 2)
            : 'No data recorded.'}
        </Text>
      </View>
    </View>
  );
}

function EmptySpace() {
  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 17,
    paddingBottom: 45,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 20,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  summaryLabel: {
    color: Colors.light.textSecondary,
    fontSize: 11,
  },
  summaryValue: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 4,
  },
  summaryHint: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 3,
  },
  filterCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 18,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 9,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 11,
    color: Colors.light.text,
    fontSize: 12,
    marginBottom: 10,
  },
  filterPicker: {
    marginBottom: 5,
  },
  label: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 6,
    marginTop: 5,
  },
  selectButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectText: {
    color: Colors.light.text,
    fontSize: 12,
  },
  selectArrow: {
    color: Colors.light.textSecondary,
    fontSize: 17,
  },
  filterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  clearButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    padding: 11,
    flex: 1,
    alignItems: 'center',
  },
  clearText: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  applyButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    padding: 11,
    alignItems: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshText: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  loading: {
    alignItems: 'center',
    padding: 35,
    gap: 10,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '800',
  },
  error: {
    color: '#B91C1C',
    fontSize: 12,
    textAlign: 'center',
  },
  logCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 13,
    marginBottom: 10,
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionText: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '800',
  },
  moduleText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  eventBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  eventBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  logDivider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 10,
  },
  detailLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  detailLabel: {
    color: Colors.light.textMuted,
    fontSize: 10,
    flex: 1,
  },
  detailValue: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '700',
    flex: 1.5,
    textAlign: 'right',
  },
  dateText: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 10,
  },
  openDetail: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 10,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  pageButton: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  pageText: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  pageInfo: {
    color: Colors.light.textSecondary,
    fontSize: 11,
  },
  disabled: {
    opacity: 0.35,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  modalHeader: {
    padding: 17,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: Colors.light.text,
    fontSize: 18,
    fontWeight: '800',
  },
  closeText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  modalContent: {
    padding: 17,
    paddingBottom: 45,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
  },
  detailHeading: {
    color: Colors.light.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 14,
  },
  detailSection: {
    marginTop: 18,
  },
  longValue: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  jsonBox: {
    backgroundColor: '#172033',
    borderRadius: 9,
    padding: 12,
  },
  jsonText: {
    color: '#E2E8F0',
    fontSize: 10,
    lineHeight: 16,
    fontFamily: 'monospace',
  },
  readOnlyNotice: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 9,
    padding: 12,
    marginTop: 20,
  },
  readOnlyText: {
    color: Colors.light.primary,
    fontSize: 11,
    lineHeight: 17,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 22,
  },
  pickerPanel: {
    backgroundColor: Colors.light.white,
    borderRadius: 13,
    padding: 16,
  },
  pickerTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  pickerOptionText: {
    color: Colors.light.text,
    fontSize: 12,
  },
  selectedOption: {
    color: Colors.light.primary,
    fontWeight: '800',
  },
});
