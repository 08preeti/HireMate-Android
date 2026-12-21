import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import type { ProfileVerificationSummary } from '../../types';

export default function EmployerVerificationScreen() {
  const router = useRouter();
  const { token, refresh } = useAuth();

  const [summary, setSummary] = useState<ProfileVerificationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docTitle, setDocTitle] = useState('Business / Government ID');
  const [error, setError] = useState('');

  const loadVerification = useCallback(async (isRefresh = false) => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const res = await api.get<ProfileVerificationSummary>('/employer/verification', token);
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load verification status.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void loadVerification();
  }, [loadVerification]);

  const handleUpload = async () => {
    if (!token) return;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) return;

      const asset = picked.assets[0];
      if (asset.size && asset.size > 5 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Maximum allowed document size is 5 MB.');
        return;
      }

      setUploading(true);
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: 'base64',
      });
      const mime = asset.mimeType || 'image/jpeg';
      const fileDataUrl = `data:${mime};base64,${base64}`;

      await api.post(
        '/employer/verification/documents',
        {
          docType: 'business_id',
          title: docTitle.trim() || asset.name || 'Verification Document',
          fileDataUrl,
          filename: asset.name,
        },
        token,
      );
      Alert.alert('Uploaded', 'Verification document uploaded.');
      await loadVerification(true);
    } catch (err) {
      Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Could not upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!token) return;
    try {
      await api.delete(`/employer/verification/documents/${encodeURIComponent(docId)}`, token);
      await loadVerification(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not delete document.');
    }
  };

  const handleSubmit = async () => {
    if (!token) return;
    setSubmitting(true);
    try {
      const res = await api.post<ProfileVerificationSummary>(
        '/employer/verification/submit',
        {},
        token,
      );
      setSummary(res);
      await refresh();
      Alert.alert('Submitted', 'Your verification request has been submitted for review.');
    } catch (err) {
      Alert.alert('Submission Failed', err instanceof Error ? err.message : 'Could not submit verification.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadVerification(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Employer Verification</Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadVerification()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : summary ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Status: {summary.status.replace(/_/g, ' ').toUpperCase()}
              </Text>
              {summary.rejectionReason ? (
                <Text style={styles.errorText}>Reason: {summary.rejectionReason}</Text>
              ) : null}
              {summary.missingFields?.length ? (
                <Text style={styles.helper}>
                  Missing profile fields: {summary.missingFields.join(', ')}
                </Text>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Upload Verification Document</Text>
              <TextInput
                style={styles.input}
                value={docTitle}
                onChangeText={setDocTitle}
                placeholder="Document title (e.g. GST / Shop Act / PAN)"
                placeholderTextColor={Colors.light.textMuted}
              />
              <Pressable
                style={[styles.secondaryBtn, uploading && styles.disabled]}
                onPress={() => void handleUpload()}
                disabled={uploading}
              >
                <Text style={styles.secondaryBtnText}>
                  {uploading ? 'Uploading...' : 'Choose & Upload Document (JPG/PNG/PDF)'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Uploaded Documents ({summary.documents?.length || 0})
              </Text>
              {!summary.documents?.length ? (
                <Text style={styles.helper}>No documents uploaded yet.</Text>
              ) : (
                summary.documents.map((doc) => {
                  const docId = doc._id || doc.id || '';
                  return (
                    <View key={docId || doc.title} style={styles.docRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.docTitle}>{doc.title}</Text>
                        <Text style={styles.docMeta}>{doc.filename || doc.docType}</Text>
                      </View>
                      {docId ? (
                        <Pressable onPress={() => void handleDeleteDoc(docId)}>
                          <Text style={styles.deleteText}>Remove</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>

            {!summary.verified ? (
              <Pressable
                style={[styles.primaryBtn, submitting && styles.disabled]}
                onPress={() => void handleSubmit()}
                disabled={submitting}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting ? 'Submitting...' : 'Submit for Verification'}
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  helper: { fontSize: 13, color: Colors.light.textSecondary },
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
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 13 },
  disabled: { opacity: 0.6 },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  docTitle: { fontSize: 14, fontWeight: '600', color: Colors.light.text },
  docMeta: { fontSize: 12, color: Colors.light.textSecondary },
  deleteText: { fontSize: 12, fontWeight: '700', color: Colors.light.danger },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
