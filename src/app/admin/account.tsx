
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
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminAuth } from '../../services/adminAuth';

type Account = Awaited<
  ReturnType<typeof adminAuth.getMyAccount>
>['data'];

export default function AdminAccountScreen() {
  const { admin, setSession, signOut } = useAdminAuth();

  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');

  const loadAccount = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.getMyAccount();
      const result = response.data;

      setAccount(result);
      setName(result.name);
      setEmail(result.email);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load your admin account.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  const saveProfile = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Invalid name', 'Enter your full name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }

    try {
      setSavingProfile(true);

      const response = await adminAuth.updateMyAccount({
        name: name.trim(),
        email: email.trim(),
      });

      const updated = response.data;
      setAccount(updated);

      if (admin) {
        setSession({
          ...admin,
          name: updated.name,
          email: updated.email,
          accountType: updated.accountType,
          permissions: updated.permissions,
          mfaEnabled: updated.mfaEnabled,
          lastLoginAt: updated.lastLoginAt,
          createdAt: updated.createdAt,
        });
      }

      setName(updated.name);
      setEmail(updated.email);

      Alert.alert('Profile updated', 'Your account details were saved.');
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error ? err.message : 'Could not update your profile.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePassword = () => {
    if (!currentPassword) {
      Alert.alert('Required', 'Enter your current password.');
      return false;
    }

    if (newPassword.length < 12) {
      Alert.alert(
        'Password too short',
        'Your new password must contain at least 12 characters.',
      );
      return false;
    }

    if (!/[A-Z]/.test(newPassword)) {
      Alert.alert('Password requirement', 'Add at least one uppercase letter.');
      return false;
    }

    if (!/[a-z]/.test(newPassword)) {
      Alert.alert('Password requirement', 'Add at least one lowercase letter.');
      return false;
    }

    if (!/[0-9]/.test(newPassword)) {
      Alert.alert('Password requirement', 'Add at least one number.');
      return false;
    }

    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      Alert.alert('Password requirement', 'Add at least one symbol.');
      return false;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Confirm your new password.');
      return false;
    }

    if (newPassword === currentPassword) {
      Alert.alert(
        'Choose a different password',
        'Your new password must be different from your current password.',
      );
      return false;
    }

    return true;
  };

  const changePassword = () => {
    if (!validatePassword()) return;

    Alert.alert(
      'Change admin password?',
      'This will revoke all active admin sessions. You will need to sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Change password',
          style: 'destructive',
          onPress: async () => {
            try {
              setSavingPassword(true);

              await adminAuth.changeMyPassword({
                currentPassword,
                newPassword,
              });

              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');

              await signOut();
              router.replace('/admin/login');
            } catch (err) {
              Alert.alert(
                'Password change failed',
                err instanceof Error
                  ? err.message
                  : 'Could not change your password.',
              );
            } finally {
              setSavingPassword(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading your account...</Text>
      </View>
    );
  }

  if (error || !account) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {error || 'Account information is unavailable.'}
        </Text>
        <Pressable style={styles.primaryButton} onPress={loadAccount}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <Text style={styles.heading}>My account</Text>
        <Text style={styles.subtitle}>
          Manage your administrator profile and password security.
        </Text>

        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {account.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.identityName}>{account.name}</Text>
            <Text style={styles.identityEmail}>{account.email}</Text>
            <Text style={styles.role}>
              {account.accountType === 'super_admin'
                ? 'SUPER ADMIN'
                : 'STAFF ADMIN'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Profile details</Text>

          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            maxLength={80}
            placeholder="Your full name"
            placeholderTextColor={Colors.light.textMuted}
          />

          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            maxLength={254}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Your email"
            placeholderTextColor={Colors.light.textMuted}
          />

          <Pressable
            style={[styles.primaryButton, savingProfile && styles.disabled]}
            disabled={savingProfile}
            onPress={saveProfile}
          >
            <Text style={styles.primaryButtonText}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account identity</Text>

          <InfoRow label="Account ID" value={account.id} />
          <InfoRow
            label="Account type"
            value={
              account.accountType === 'super_admin'
                ? 'Super Admin'
                : 'Staff Admin'
            }
          />
          <InfoRow label="Status" value={account.status} />
          <InfoRow
            label="Two-factor authentication"
            value={account.mfaEnabled ? 'Enabled' : 'Not enabled'}
            positive={account.mfaEnabled}
          />
          <InfoRow
            label="Last login"
            value={
              account.lastLoginAt
                ? new Date(account.lastLoginAt).toLocaleString()
                : 'Not available'
            }
          />
          <InfoRow
            label="Account created"
            value={new Date(account.createdAt).toLocaleDateString()}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Permissions</Text>
          <Text style={styles.cardDescription}>
            Permissions currently assigned to your admin account.
          </Text>

          {account.permissions.length === 0 ? (
            <Text style={styles.muted}>No individual permissions assigned.</Text>
          ) : (
            <View style={styles.permissionList}>
              {account.permissions.map((permission) => (
                <View key={permission} style={styles.permissionChip}>
                  <Text style={styles.permissionText}>{permission}</Text>
                </View>
              ))}
            </View>
          )}

          {account.accountType === 'super_admin' ? (
            <Text style={styles.superAdminNote}>
              Super Admin implicitly has all platform permissions.
            </Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Change password</Text>
          <Text style={styles.cardDescription}>
            Use at least 12 characters, including uppercase and lowercase
            letters, a number and a symbol.
          </Text>

          <Text style={styles.label}>Current password</Text>
          <TextInput
            style={styles.input}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder="Current password"
            placeholderTextColor={Colors.light.textMuted}
          />

          <Text style={styles.label}>New password</Text>
          <TextInput
            style={styles.input}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder="New password"
            placeholderTextColor={Colors.light.textMuted}
          />

          <Text style={styles.label}>Confirm new password</Text>
          <TextInput
            style={styles.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder="Confirm new password"
            placeholderTextColor={Colors.light.textMuted}
          />

          <View style={styles.warning}>
            <Text style={styles.warningTitle}>Session security</Text>
            <Text style={styles.warningText}>
              Changing your password signs you out on all devices and revokes
              existing admin sessions.
            </Text>
          </View>

          <Pressable
            style={[styles.dangerButton, savingPassword && styles.disabled]}
            disabled={savingPassword}
            onPress={changePassword}
          >
            <Text style={styles.dangerButtonText}>
              {savingPassword ? 'Changing password...' : 'Change password'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Admin account settings are protected by your authenticated admin
          session and server-side permission checks.
        </Text>
      </ScrollView>
    </View>
  );
}

function InfoRow({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, positive && styles.positive]}>
        {value}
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
    padding: 17,
    paddingBottom: 45,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: 24,
    gap: 12,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 20,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
    marginBottom: 16,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 25,
    backgroundColor: Colors.light.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.light.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  identityName: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '900',
  },
  identityEmail: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  role: {
    color: Colors.light.primary,
    fontSize: 9,
    fontWeight: '900',
    marginTop: 6,
  },
  card: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardTitle: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 12,
  },
  cardDescription: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: -5,
    marginBottom: 10,
  },
  label: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 11,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 12,
    color: Colors.light.text,
    fontSize: 12,
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 9,
    padding: 13,
    alignItems: 'center',
    marginTop: 15,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  infoRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingVertical: 11,
    gap: 5,
  },
  infoLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  infoValue: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
  },
  positive: {
    color: '#15803D',
  },
  permissionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  permissionChip: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  permissionText: {
    color: Colors.light.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  superAdminNote: {
    color: Colors.light.primary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
  },
  warning: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 9,
    padding: 11,
    marginTop: 14,
  },
  warningTitle: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '900',
  },
  warningText: {
    color: '#92400E',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },
  dangerButton: {
    backgroundColor: '#B91C1C',
    borderRadius: 9,
    padding: 13,
    alignItems: 'center',
    marginTop: 14,
  },
  dangerButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  disabled: {
    opacity: 0.55,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 9,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 8,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 10,
  },
  error: {
    color: '#B91C1C',
    fontSize: 11,
    textAlign: 'center',
  },
});
