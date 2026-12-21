import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

export default function AdminRecoverScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRecover = async () => {
    if (!email.trim() || !token.trim() || newPassword.length < 12) {
      Alert.alert(
        'Invalid Input',
        'Enter your Super Admin email, operator-issued recovery token, and a new password (12+ characters).',
      );
      return;
    }

    setLoading(true);
    try {
      const res = await adminAuth.recover({
        email: email.trim(),
        token: token.trim(),
        newPassword,
      });
      Alert.alert('Password Reset', res.message || 'Password updated. Please sign in.', [
        { text: 'OK', onPress: () => router.replace('/admin/login') },
      ]);
    } catch (err) {
      Alert.alert(
        'Recovery Failed',
        err instanceof Error ? err.message : 'Unable to recover account.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back to Admin Login</Text>
          </Pressable>

          <View style={styles.card}>
            <Text style={styles.title}>Super Admin Recovery</Text>
            <Text style={styles.helper}>
              Requires an operator-issued recovery token generated on the server (`npm run admin:recover`).
            </Text>

            <Text style={styles.label}>Admin Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="superadmin@example.com"
              placeholderTextColor={Colors.light.textMuted}
            />

            <Text style={styles.label}>Recovery Token</Text>
            <TextInput
              style={styles.input}
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              placeholder="Paste recovery token"
              placeholderTextColor={Colors.light.textMuted}
            />

            <Text style={styles.label}>New Password (min 12 chars)</Text>
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="Enter new strong password"
              placeholderTextColor={Colors.light.textMuted}
            />

            <Pressable
              style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
              onPress={() => void handleRecover()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.light.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Reset Password</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  helper: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.light.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.light.text,
  },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 15 },
});
