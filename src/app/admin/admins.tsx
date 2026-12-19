
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

type AdminItem = {
  id: string;
  name: string;
  email: string;
  accountType: 'super_admin' | 'staff_admin';
  permissions: string[];
  status: 'active' | 'deactivated';
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  activeSessions: number;
};

type PermissionMeta = {
  data: string[];
  presets: {
    key: string;
    label: string;
    permissions: string[];
  }[];
};

const PAGE_SIZE = 20;

const PERMISSION_LABELS: Record<string, string> = {
  'dashboard.view': 'Dashboard',
  'users.view': 'View workers and employers',
  'users.manage': 'Manage users',
  'users.export': 'Export users',
  'jobs.view': 'View jobs',
  'jobs.manage': 'Moderate jobs',
  'jobs.export': 'Export jobs',
  'applications.view': 'View applications',
  'work.view': 'View work records',
  'reports.manage': 'Manage reports',
  'announcements.manage': 'Manage announcements',
  'analytics.view': 'View analytics',
  'jarvis.view': 'View JARVIS telemetry',
  'settings.manage': 'Manage platform settings',
  'audit.view': 'View audit logs',
};

export default function AdminAdminsScreen() {
  const [admins, setAdmins] = useState<AdminItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionMeta | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [modal, setModal] = useState<
    'create' | 'edit' | 'password' | 'activity' | null
  >(null);

  const [selected, setSelected] = useState<AdminItem | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [activityRows, setActivityRows] = useState<
    {
      id: string;
      action: string;
      module: string;
      targetLabel: string;
      occurredAt: string;
    }[]
  >([]);

  const loadAdmins = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.listStaffAdmins({
        page,
        limit: PAGE_SIZE,
        search,
        status,
      });

      setAdmins(response.data);
      setPages(response.pagination.pages);
      setTotal(response.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load staff admins.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  const loadPermissions = useCallback(async () => {
    try {
      const response = await adminAuth.getAdminPermissionCatalogue();
      setPermissions(response);
    } catch {
      setPermissions(null);
    }
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  useEffect(() => {
    void loadPermissions();
  }, [loadPermissions]);

  const openCreate = () => {
    setSelected(null);
    setName('');
    setEmail('');
    setPassword('');
    setSelectedPermissions([]);
    setModal('create');
  };

  const openEdit = (item: AdminItem) => {
    setSelected(item);
    setName(item.name);
    setEmail(item.email);
    setSelectedPermissions([...item.permissions]);
    setModal('edit');
  };

  const togglePermission = (permission: string) => {
    setSelectedPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  };

  const saveAdmin = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Invalid name', 'Enter a name with at least 2 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }

    if (modal === 'create' && password.length < 12) {
      Alert.alert(
        'Password too short',
        'The initial password must contain at least 12 characters.',
      );
      return;
    }

    try {
      setSaving(true);

      if (modal === 'create') {
        await adminAuth.createStaffAdmin({
          name: name.trim(),
          email: email.trim(),
          password,
          permissions: selectedPermissions,
        });
      } else if (modal === 'edit' && selected) {
        await adminAuth.updateStaffAdmin(selected.id, {
          name: name.trim(),
          email: email.trim(),
          permissions: selectedPermissions,
        });
      }

      setModal(null);
      await loadAdmins();
      Alert.alert(
        'Success',
        modal === 'create'
          ? 'Staff admin created.'
          : 'Staff admin updated.',
      );
    } catch (err) {
      Alert.alert(
        'Request failed',
        err instanceof Error ? err.message : 'Could not save staff admin.',
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = (item: AdminItem) => {
    const action = item.status === 'active' ? 'deactivate' : 'activate';

    Alert.alert(
      `${action.charAt(0).toUpperCase()}${action.slice(1)} staff admin?`,
      item.status === 'active'
        ? 'This will disable the account and revoke all its active sessions.'
        : 'This will reactivate the staff admin account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action,
          style: item.status === 'active' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await adminAuth.toggleStaffAdmin(item.id);
              await loadAdmins();
            } catch (err) {
              Alert.alert(
                'Request failed',
                err instanceof Error ? err.message : 'Could not update status.',
              );
            }
          },
        },
      ],
    );
  };

  const revokeSessions = (item: AdminItem) => {
    Alert.alert(
      'Revoke all sessions?',
      `All active sessions for ${item.name} will be revoked.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke sessions',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminAuth.revokeStaffAdminSessions(item.id);
              await loadAdmins();
              Alert.alert('Success', 'All sessions have been revoked.');
            } catch (err) {
              Alert.alert(
                'Request failed',
                err instanceof Error ? err.message : 'Could not revoke sessions.',
              );
            }
          },
        },
      ],
    );
  };

  const openPasswordReset = (item: AdminItem) => {
    setSelected(item);
    setPassword('');
    setModal('password');
  };

  const resetPassword = async () => {
    if (!selected) return;

    if (password.length < 12) {
      Alert.alert(
        'Password too short',
        'The new password must contain at least 12 characters.',
      );
      return;
    }

    try {
      setSaving(true);
      await adminAuth.resetStaffAdminPassword(selected.id, password);
      setModal(null);
      setPassword('');
      await loadAdmins();
      Alert.alert(
        'Password reset',
        'The password was reset and the admin sessions were revoked.',
      );
    } catch (err) {
      Alert.alert(
        'Request failed',
        err instanceof Error ? err.message : 'Could not reset password.',
      );
    } finally {
      setSaving(false);
    }
  };

  const openActivity = async (item: AdminItem) => {
    setSelected(item);
    setActivityRows([]);
    setModal('activity');

    try {
      const response = await adminAuth.getStaffAdminActivity(item.id);
      setActivityRows(response.data);
    } catch (err) {
      Alert.alert(
        'Activity unavailable',
        err instanceof Error ? err.message : 'Could not load activity.',
      );
    }
  };

  const changeFilter = (nextStatus: string) => {
    setStatus(nextStatus);
    setPage(1);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <Text style={styles.heading}>Staff admins</Text>
        <Text style={styles.subtitle}>
          Create staff accounts and control their platform permissions.
        </Text>

        <View style={styles.protectedNotice}>
          <Text style={styles.protectedTitle}>Super Admin protected</Text>
          <Text style={styles.protectedText}>
            Super Admin accounts cannot be edited, deactivated or reset here.
            Only staff admin accounts can be managed.
          </Text>
        </View>

        <Pressable style={styles.createButton} onPress={openCreate}>
          <Text style={styles.createButtonText}>＋ Create staff admin</Text>
        </Pressable>

        <TextInput
          style={styles.search}
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search name or email..."
          placeholderTextColor={Colors.light.textMuted}
        />

        <View style={styles.filters}>
          {[
            { label: 'All', value: '' },
            { label: 'Active', value: 'active' },
            { label: 'Deactivated', value: 'deactivated' },
          ].map((filter) => (
            <Pressable
              key={filter.value || 'all'}
              onPress={() => changeFilter(filter.value)}
              style={[
                styles.filterButton,
                status === filter.value && styles.filterActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  status === filter.value && styles.filterTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.resultCount}>
          {total.toLocaleString()} administrator accounts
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
            <Pressable onPress={loadAdmins}>
              <Text style={styles.retry}>Retry</Text>
            </Pressable>
          </View>
        ) : admins.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No administrators found</Text>
            <Text style={styles.muted}>
              Try changing the search or status filter.
            </Text>
          </View>
        ) : (
          admins.map((item) => (
            <View key={item.id} style={styles.adminCard}>
              <View style={styles.adminHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {item.name.slice(0, 2).toUpperCase()}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.adminName}>{item.name}</Text>
                  <Text style={styles.adminEmail}>{item.email}</Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    item.status === 'active'
                      ? styles.activePill
                      : styles.inactivePill,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      item.status === 'active'
                        ? styles.activeText
                        : styles.inactiveText,
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Account type</Text>
                <Text style={styles.metaValue}>
                  {item.accountType === 'super_admin'
                    ? 'Super Admin'
                    : 'Staff Admin'}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Permissions</Text>
                <Text style={styles.metaValue}>
                  {item.accountType === 'super_admin'
                    ? 'All permissions'
                    : `${item.permissions.length} granted`}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>MFA</Text>
                <Text style={styles.metaValue}>
                  {item.mfaEnabled ? 'Enabled' : 'Not enabled'}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Active sessions</Text>
                <Text style={styles.metaValue}>
                  {item.activeSessions}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Last login</Text>
                <Text style={styles.metaValue}>
                  {item.lastLoginAt
                    ? new Date(item.lastLoginAt).toLocaleDateString()
                    : 'Never'}
                </Text>
              </View>

              {item.accountType === 'staff_admin' ? (
                <View style={styles.actions}>
                  <ActionButton
                    label="Edit"
                    onPress={() => openEdit(item)}
                  />
                  <ActionButton
                    label="Activity"
                    onPress={() => openActivity(item)}
                  />
                  <ActionButton
                    label="Reset password"
                    onPress={() => openPasswordReset(item)}
                  />
                  <ActionButton
                    label="Revoke sessions"
                    onPress={() => revokeSessions(item)}
                    danger
                  />
                  <ActionButton
                    label={
                      item.status === 'active' ? 'Deactivate' : 'Activate'
                    }
                    onPress={() => toggleStatus(item)}
                    danger={item.status === 'active'}
                  />
                </View>
              ) : (
                <Text style={styles.protectedLabel}>
                  Protected Super Admin account
                </Text>
              )}
            </View>
          ))
        )}

        <View style={styles.pagination}>
          <Pressable
            disabled={page <= 1 || loading}
            onPress={() => setPage((value) => Math.max(1, value - 1))}
            style={[styles.pageButton, page <= 1 && styles.pageDisabled]}
          >
            <Text style={styles.pageText}>Previous</Text>
          </Pressable>

          <Text style={styles.pageInfo}>
            Page {page} of {Math.max(1, pages)}
          </Text>

          <Pressable
            disabled={page >= pages || loading}
            onPress={() => setPage((value) => Math.min(pages, value + 1))}
            style={[
              styles.pageButton,
              page >= pages && styles.pageDisabled,
            ]}
          >
            <Text style={styles.pageText}>Next</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={modal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {modal === 'create'
                    ? 'Create staff admin'
                    : modal === 'edit'
                      ? 'Edit staff admin'
                      : modal === 'password'
                        ? 'Reset password'
                        : 'Admin activity'}
                </Text>

                <Pressable onPress={() => setModal(null)}>
                  <Text style={styles.close}>✕</Text>
                </Pressable>
              </View>

              {modal === 'create' || modal === 'edit' ? (
                <>
                  <Text style={styles.label}>Full name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Admin name"
                    placeholderTextColor={Colors.light.textMuted}
                  />

                  <Text style={styles.label}>Email address</Text>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="admin@example.com"
                    placeholderTextColor={Colors.light.textMuted}
                  />

                  {modal === 'create' ? (
                    <>
                      <Text style={styles.label}>Initial password</Text>
                      <TextInput
                        style={styles.input}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        placeholder="At least 12 characters"
                        placeholderTextColor={Colors.light.textMuted}
                      />
                    </>
                  ) : null}

                  <Text style={styles.permissionHeading}>
                    Permissions ({selectedPermissions.length})
                  </Text>

                  {permissions?.data.map((permission) => (
                    <View key={permission} style={styles.permissionRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.permissionName}>
                          {PERMISSION_LABELS[permission] || permission}
                        </Text>
                        <Text style={styles.permissionCode}>
                          {permission}
                        </Text>
                      </View>
                      <Switch
                        value={selectedPermissions.includes(permission)}
                        onValueChange={() => togglePermission(permission)}
                        trackColor={{
                          false: Colors.light.border,
                          true: Colors.light.primary,
                        }}
                      />
                    </View>
                  ))}

                  {!permissions ? (
                    <Text style={styles.error}>
                      Permission catalogue could not be loaded. Refresh and try
                      again before assigning permissions.
                    </Text>
                  ) : null}

                  <Text style={styles.helper}>
                    The server checks permissions on every protected request.
                    Staff admins only receive the access selected here.
                  </Text>

                  <Pressable
                    style={[
                      styles.saveButton,
                      (saving || !permissions) && styles.pageDisabled,
                    ]}
                    disabled={saving || !permissions}
                    onPress={saveAdmin}
                  >
                    <Text style={styles.saveText}>
                      {saving
                        ? 'Saving...'
                        : modal === 'create'
                          ? 'Create staff admin'
                          : 'Save changes'}
                    </Text>
                  </Pressable>
                </>
              ) : null}

              {modal === 'password' ? (
                <>
                  <Text style={styles.helper}>
                    Set a new password for {selected?.name}. All existing
                    sessions will be revoked.
                  </Text>
                  <Text style={styles.label}>New password</Text>
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    placeholder="At least 12 characters"
                    placeholderTextColor={Colors.light.textMuted}
                  />
                  <Pressable
                    style={styles.saveButton}
                    disabled={saving}
                    onPress={resetPassword}
                  >
                    <Text style={styles.saveText}>
                      {saving ? 'Resetting...' : 'Reset password'}
                    </Text>
                  </Pressable>
                </>
              ) : null}

              {modal === 'activity' ? (
                <>
                  <Text style={styles.helper}>
                    Recent audit activity for {selected?.name}.
                  </Text>

                  {activityRows.length === 0 ? (
                    <Text style={styles.muted}>
                      No activity found, or the activity could not be loaded.
                    </Text>
                  ) : (
                    activityRows.map((row) => (
                      <View key={row.id} style={styles.activityRow}>
                        <Text style={styles.activityAction}>
                          {row.action}
                        </Text>
                        <Text style={styles.activityDetail}>
                          {row.module} · {row.targetLabel || 'No target'}
                        </Text>
                        <Text style={styles.activityDate}>
                          {new Date(row.occurredAt).toLocaleString()}
                        </Text>
                      </View>
                    ))
                  )}
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  danger = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.actionButton, danger && styles.dangerAction]}
    >
      <Text
        style={[
          styles.actionText,
          danger && styles.dangerActionText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 16,
    paddingBottom: 45,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 20,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
    marginBottom: 15,
  },
  protectedNotice: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
  },
  protectedTitle: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '900',
  },
  protectedText: {
    color: '#1E40AF',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  createButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 9,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  search: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 12,
    fontSize: 12,
    color: Colors.light.text,
  },
  filters: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
  },
  filterButton: {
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
  resultCount: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 16,
    marginBottom: 9,
  },
  adminCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 13,
    marginBottom: 10,
  },
  adminHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 12,
  },
  avatar: {
    width: 37,
    height: 37,
    borderRadius: 20,
    backgroundColor: Colors.light.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '900',
  },
  adminName: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '900',
  },
  adminEmail: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 3,
  },
  statusPill: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  activePill: {
    backgroundColor: '#DCFCE7',
  },
  inactivePill: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  activeText: {
    color: '#15803D',
  },
  inactiveText: {
    color: '#B91C1C',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingVertical: 9,
  },
  metaLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
  },
  metaValue: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: 11,
    marginTop: 3,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  actionText: {
    color: Colors.light.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  dangerAction: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  dangerActionText: {
    color: '#B91C1C',
  },
  protectedLabel: {
    color: Colors.light.textMuted,
    fontSize: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: 10,
  },
  empty: {
    backgroundColor: Colors.light.white,
    borderRadius: 10,
    padding: 22,
    alignItems: 'center',
    marginTop: 12,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '900',
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 7,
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
    marginTop: 12,
  },
  pageButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  pageDisabled: {
    opacity: 0.4,
  },
  pageText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  pageInfo: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '90%',
    backgroundColor: Colors.light.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 17,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: Colors.light.text,
    fontSize: 17,
    fontWeight: '900',
  },
  close: {
    color: Colors.light.textSecondary,
    fontSize: 19,
    padding: 5,
  },
  label: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 12,
    color: Colors.light.text,
    fontSize: 12,
  },
  permissionHeading: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 18,
    marginBottom: 8,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingVertical: 9,
  },
  permissionName: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '800',
  },
  permissionCode: {
    color: Colors.light.textMuted,
    fontSize: 8,
    marginTop: 3,
  },
  helper: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    lineHeight: 16,
    marginVertical: 12,
  },
  saveButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 9,
    padding: 14,
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 12,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  activityRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingVertical: 11,
  },
  activityAction: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
  },
  activityDetail: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  activityDate: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 4,
  },
});
