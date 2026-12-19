
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: 'workers' | 'employers' | 'all';
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  priority: 'normal' | 'important' | 'urgent';
  scheduledAt: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy?: { name: string; email: string };
  delivery: {
    status: 'not_sent' | 'sent' | 'failed';
    message?: string;
    attemptedAt?: string;
  };
};

type FormState = {
  title: string;
  body: string;
  audience: Announcement['audience'];
  priority: Announcement['priority'];
  status: 'draft' | 'scheduled';
  scheduledAt: string;
};

const EMPTY_FORM: FormState = {
  title: '',
  body: '',
  audience: 'all',
  priority: 'normal',
  status: 'draft',
  scheduledAt: '',
};

const PAGE_SIZE = 20;

export default function AdminAnnouncementsScreen() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [audience, setAudience] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const loadAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.listAnnouncements({
        page,
        limit: PAGE_SIZE,
        search: search.trim(),
        status,
        audience,
      });

      setItems(response.data);
      setPages(response.pagination.pages);
      setTotal(response.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load announcements.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, audience]);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  const updateForm = <K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item: Announcement) => {
    if (item.status === 'archived') {
      Alert.alert(
        'Archived announcement',
        'Archived announcements cannot be edited.',
      );
      return;
    }

    setEditing(item);

    let localSchedule = '';

    if (item.scheduledAt) {
      const date = new Date(item.scheduledAt);

      if (!Number.isNaN(date.getTime())) {
        const pad = (n: number) => String(n).padStart(2, '0');

        localSchedule =
          `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
          `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
      }
    }

    setForm({
      title: item.title,
      body: item.body,
      audience: item.audience,
      priority: item.priority,
      status: item.status === 'scheduled' ? 'scheduled' : 'draft',
      scheduledAt: localSchedule,
    });

    setModalOpen(true);
  };

  const submitForm = async () => {
    if (form.title.trim().length < 3) {
      Alert.alert('Title required', 'Enter at least 3 characters.');
      return;
    }

    if (form.body.trim().length < 10) {
      Alert.alert('Content required', 'Enter at least 10 characters.');
      return;
    }

    let scheduledAt: string | null = null;

    if (form.status === 'scheduled') {
      if (!form.scheduledAt.trim()) {
        Alert.alert('Schedule required', 'Choose a date and time.');
        return;
      }

      const date = new Date(form.scheduledAt);

      if (
        Number.isNaN(date.getTime()) ||
        date.getTime() <= Date.now()
      ) {
        Alert.alert(
          'Invalid schedule',
          'Choose a valid future date and time.',
        );
        return;
      }

      scheduledAt = date.toISOString();
    }

    try {
      setSaving(true);

      if (editing) {
        await adminAuth.updateAnnouncement(editing.id, {
          title: form.title.trim(),
          body: form.body.trim(),
          audience: form.audience,
          priority: form.priority,
          scheduledAt,
        });
      } else {
        await adminAuth.createAnnouncement({
          title: form.title.trim(),
          body: form.body.trim(),
          audience: form.audience,
          priority: form.priority,
          status: form.status,
          scheduledAt,
        });
      }

      setModalOpen(false);
      await loadAnnouncements();

      Alert.alert(
        'Success',
        editing ? 'Announcement updated.' : 'Announcement created.',
      );
    } catch (err) {
      Alert.alert(
        'Save failed',
        err instanceof Error
          ? err.message
          : 'Could not save announcement.',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmAction = (
    item: Announcement,
    action: 'publish' | 'archive' | 'delete',
  ) => {
    const title =
      action === 'publish'
        ? 'Publish announcement?'
        : action === 'archive'
          ? 'Archive announcement?'
          : 'Delete announcement?';

    const message =
      action === 'publish'
        ? `Publish "${item.title}"? This creates in-app notifications for the selected audience.`
        : action === 'archive'
          ? `Archive "${item.title}"?`
          : `Permanently delete "${item.title}"?`;

    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: action.charAt(0).toUpperCase() + action.slice(1),
        style: action === 'delete' ? 'destructive' : 'default',
        onPress: async () => {
          try {
            setSaving(true);

            if (action === 'publish') {
              await adminAuth.publishAnnouncement(item.id);
            } else if (action === 'archive') {
              await adminAuth.archiveAnnouncement(item.id);
            } else {
              await adminAuth.deleteAnnouncement(item.id);
            }

            await loadAnnouncements();

            Alert.alert(
              'Success',
              action === 'publish'
                ? 'Announcement published. Delivery information is shown on its card.'
                : action === 'archive'
                  ? 'Announcement archived.'
                  : 'Announcement deleted.',
            );
          } catch (err) {
            Alert.alert(
              'Action failed',
              err instanceof Error
                ? err.message
                : 'Could not complete this action.',
            );
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };

  const changeFilter = (
    key: 'status' | 'audience',
    value: string,
  ) => {
    if (key === 'status') {
      setStatus(value);
    } else {
      setAudience(value);
    }

    setPage(1);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <View style={styles.headingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Announcements</Text>
            <Text style={styles.subtitle}>
              Send in-app notices to workers and employers.
            </Text>
          </View>

          <Pressable
            style={styles.refreshButton}
            onPress={loadAnnouncements}
          >
            <Text style={styles.refreshText}>↻ Refresh</Text>
          </Pressable>
        </View>

        <Pressable style={styles.createButton} onPress={openCreate}>
          <Text style={styles.createButtonText}>
            ＋ New announcement
          </Text>
        </Pressable>

        <TextInput
          style={styles.search}
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search title or content..."
          placeholderTextColor={Colors.light.textMuted}
        />

        <Text style={styles.filterLabel}>Status</Text>

        <View style={styles.filters}>
          {[
            ['All', ''],
            ['Draft', 'draft'],
            ['Scheduled', 'scheduled'],
            ['Published', 'published'],
            ['Archived', 'archived'],
          ].map(([label, value]) => (
            <FilterButton
              key={value || 'all-status'}
              label={label}
              active={status === value}
              onPress={() => changeFilter('status', value)}
            />
          ))}
        </View>

        <Text style={styles.filterLabel}>Audience</Text>

        <View style={styles.filters}>
          {[
            ['Everyone', ''],
            ['All users', 'all'],
            ['Workers', 'workers'],
            ['Employers', 'employers'],
          ].map(([label, value]) => (
            <FilterButton
              key={value || 'all-audience'}
              label={label}
              active={audience === value}
              onPress={() => changeFilter('audience', value)}
            />
          ))}
        </View>

        <Text style={styles.resultCount}>
          {total.toLocaleString()} announcements
        </Text>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={Colors.light.primary}
            style={{ marginTop: 30 }}
          />
        ) : error ? (
          <View style={styles.empty}>
            <Text style={styles.error}>{error}</Text>
            <Pressable onPress={loadAnnouncements}>
              <Text style={styles.retry}>Retry</Text>
            </Pressable>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              No announcements found
            </Text>
            <Text style={styles.muted}>
              Try another filter or create a new announcement.
            </Text>
          </View>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {item.audience === 'all'
                      ? 'Everyone'
                      : item.audience === 'workers'
                        ? 'Workers'
                        : 'Employers'}
                    {' · '}
                    {item.priority.toUpperCase()}
                  </Text>
                </View>

                <StatusPill status={item.status} />
              </View>

              <Text style={styles.body} numberOfLines={5}>
                {item.body}
              </Text>

              <View style={styles.infoBlock}>
                <InfoLine
                  label="Created"
                  value={new Date(item.createdAt).toLocaleString()}
                />

                {item.scheduledAt ? (
                  <InfoLine
                    label="Scheduled"
                    value={new Date(item.scheduledAt).toLocaleString()}
                  />
                ) : null}

                {item.publishedAt ? (
                  <InfoLine
                    label="Published"
                    value={new Date(item.publishedAt).toLocaleString()}
                  />
                ) : null}

                <InfoLine
                  label="Delivery"
                  value={item.delivery?.status || 'not_sent'}
                />

                {item.delivery?.message ? (
                  <Text style={styles.deliveryMessage}>
                    {item.delivery.message}
                  </Text>
                ) : null}
              </View>

              <View style={styles.actions}>
                {item.status !== 'archived' ? (
                  <ActionButton
                    label="Edit"
                    onPress={() => openEdit(item)}
                  />
                ) : null}

                {item.status === 'draft' ||
                item.status === 'scheduled' ? (
                  <ActionButton
                    label="Publish"
                    onPress={() => confirmAction(item, 'publish')}
                    primary
                  />
                ) : null}

                {item.status !== 'archived' ? (
                  <ActionButton
                    label="Archive"
                    onPress={() => confirmAction(item, 'archive')}
                  />
                ) : null}

                {item.status !== 'published' &&
                item.status !== 'scheduled' ? (
                  <ActionButton
                    label="Delete"
                    onPress={() => confirmAction(item, 'delete')}
                    danger
                  />
                ) : null}
              </View>
            </View>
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
            Page {page} of {Math.max(1, pages)}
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
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saving) {
            setModalOpen(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editing
                    ? 'Edit announcement'
                    : 'New announcement'}
                </Text>

                <Pressable
                  disabled={saving}
                  onPress={() => setModalOpen(false)}
                >
                  <Text style={styles.close}>✕</Text>
                </Pressable>
              </View>

              <Text style={styles.formLabel}>Title</Text>
              <TextInput
                style={styles.input}
                value={form.title}
                onChangeText={(value) =>
                  updateForm('title', value)
                }
                maxLength={160}
                placeholder="Short, clear headline"
                placeholderTextColor={Colors.light.textMuted}
              />

              <Text style={styles.formLabel}>Message</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.body}
                onChangeText={(value) =>
                  updateForm('body', value)
                }
                maxLength={5000}
                multiline
                textAlignVertical="top"
                placeholder="Write the announcement..."
                placeholderTextColor={Colors.light.textMuted}
              />

              <Text style={styles.formLabel}>Audience</Text>
              <ChoiceRow
                options={[
                  { label: 'Everyone', value: 'all' },
                  { label: 'Workers', value: 'workers' },
                  { label: 'Employers', value: 'employers' },
                ]}
                value={form.audience}
                onChange={(value) =>
                  updateForm(
                    'audience',
                    value as FormState['audience'],
                  )
                }
              />

              <Text style={styles.formLabel}>Priority</Text>
              <ChoiceRow
                options={[
                  { label: 'Normal', value: 'normal' },
                  { label: 'Important', value: 'important' },
                  { label: 'Urgent', value: 'urgent' },
                ]}
                value={form.priority}
                onChange={(value) =>
                  updateForm(
                    'priority',
                    value as FormState['priority'],
                  )
                }
              />

              {editing ? (
                <Text style={styles.helper}>
                  Existing announcements keep their current status.
                  Use the Publish or Archive action on the card to
                  change it.
                </Text>
              ) : (
                <>
                  <Text style={styles.formLabel}>Publication</Text>
                  <ChoiceRow
                    options={[
                      { label: 'Save draft', value: 'draft' },
                      { label: 'Schedule', value: 'scheduled' },
                    ]}
                    value={form.status}
                    onChange={(value) =>
                      updateForm(
                        'status',
                        value as FormState['status'],
                      )
                    }
                  />
                </>
              )}

              {form.status === 'scheduled' ? (
                <>
                  <Text style={styles.formLabel}>
                    Schedule date and time
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={form.scheduledAt}
                    onChangeText={(value) =>
                      updateForm('scheduledAt', value)
                    }
                    placeholder="YYYY-MM-DDTHH:mm"
                    placeholderTextColor={Colors.light.textMuted}
                    autoCapitalize="none"
                  />
                  <Text style={styles.helper}>
                    Enter local date and time, for example
                    2027-01-15T10:30. The app converts this to an ISO
                    timestamp before sending.
                  </Text>
                </>
              ) : null}

              {editing?.status === 'published' ? (
                <View style={styles.warning}>
                  <Text style={styles.warningText}>
                    This announcement is already published. Editing
                    it will not resend notifications to users.
                  </Text>
                </View>
              ) : null}

              <Pressable
                style={[
                  styles.saveButton,
                  saving && styles.disabled,
                ]}
                disabled={saving}
                onPress={submitForm}
              >
                <Text style={styles.saveText}>
                  {saving
                    ? 'Saving...'
                    : editing
                      ? 'Save changes'
                      : 'Create announcement'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FilterButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.filterButton,
        active && styles.filterActive,
      ]}
    >
      <Text
        style={[
          styles.filterText,
          active && styles.filterTextActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function StatusPill({ status }: { status: string }) {
  const color =
    status === 'published'
      ? '#15803D'
      : status === 'scheduled'
        ? '#1D4ED8'
        : status === 'archived'
          ? '#64748B'
          : '#A16207';

  const background =
    status === 'published'
      ? '#DCFCE7'
      : status === 'scheduled'
        ? '#DBEAFE'
        : status === 'archived'
          ? '#F1F5F9'
          : '#FEF3C7';

  return (
    <View
      style={[
        styles.statusPill,
        { backgroundColor: background },
      ]}
    >
      <Text style={[styles.statusText, { color }]}>
        {status}
      </Text>
    </View>
  );
}

function InfoLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoLine}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  primary,
  danger,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.actionButton,
        primary && styles.primaryAction,
        danger && styles.dangerAction,
      ]}
    >
      <Text
        style={[
          styles.actionText,
          primary && styles.primaryActionText,
          danger && styles.dangerActionText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function ChoiceRow({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.choiceRow}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          style={[
            styles.choice,
            value === option.value && styles.choiceSelected,
          ]}
        >
          <Text
            style={[
              styles.choiceText,
              value === option.value && styles.choiceTextSelected,
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 22,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 5,
  },
  refreshButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  refreshText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 12,
  },
  createButton: {
    backgroundColor: Colors.light.primary,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 18,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  search: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#0F172A',
    marginBottom: 18,
  },
  filterLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 4,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  filterButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  filterActive: {
    backgroundColor: '#E0E7FF',
    borderColor: Colors.light.primary,
  },
  filterText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: Colors.light.primary,
  },
  resultCount: {
    color: '#64748B',
    fontSize: 13,
    marginBottom: 14,
  },
  empty: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 7,
  },
  muted: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
  },
  error: {
    color: '#B91C1C',
    fontSize: 13,
    textAlign: 'center',
  },
  retry: {
    color: Colors.light.primary,
    fontWeight: '700',
    marginTop: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  itemTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 5,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  body: {
    color: '#334155',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 15,
  },
  infoBlock: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  infoLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 5,
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 12,
  },
  infoValue: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  deliveryMessage: {
    color: '#B45309',
    fontSize: 11,
    marginTop: 7,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  primaryAction: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  dangerAction: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  actionText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
  },
  primaryActionText: {
    color: '#FFFFFF',
  },
  dangerActionText: {
    color: '#B91C1C',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 20,
  },
  pageButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  disabled: {
    opacity: 0.4,
  },
  pageText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '600',
  },
  pageInfo: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    color: '#0F172A',
    fontSize: 19,
    fontWeight: '800',
  },
  close: {
    color: '#64748B',
    fontSize: 21,
    paddingHorizontal: 5,
  },
  formLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: '#0F172A',
    fontSize: 14,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  helper: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
  warning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  warningText: {
    color: '#92400E',
    fontSize: 12,
    lineHeight: 18,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  choiceSelected: {
    backgroundColor: '#E0E7FF',
    borderColor: Colors.light.primary,
  },
  choiceText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  choiceTextSelected: {
    color: Colors.light.primary,
    fontWeight: '800',
  },
  saveButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 11,
    padding: 15,
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
