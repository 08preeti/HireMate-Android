
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Colors, Radius, Spacing } from '../../constants/theme';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENTS = 8;

const DOCUMENT_TYPES = [
  { key: 'aadhaar', label: 'Aadhaar Card' },
  { key: 'pan', label: 'PAN Card' },
  { key: 'driving_license', label: 'Driving Licence' },
  { key: 'voter_id', label: 'Voter ID' },
  { key: 'passport', label: 'Passport' },
  { key: 'address_proof', label: 'Address Proof' },
  { key: 'other', label: 'Other Document' },
];

interface VerificationDocument {
  id: string;
  docType: string;
  title: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  status: 'submitted' | 'approved' | 'reupload_requested';
  reviewNote?: string;
  uploadedAt: string;
  url?: string;
}

interface VerificationCheck {
  key: string;
  label: string;
  required: boolean;
  done: boolean;
}

interface VerificationSummary {
  status: 'pending' | 'more_info_requested' | 'approved' | 'rejected';
  verified: boolean;
  submitted: boolean;
  submittedAt: string | null;
  reviewedAt: string | null;
  rejectionReason: string;
  notes: string;
  missingFields: string[];
  governmentIdType?: string;
  governmentIdMasked?: string;
  completeness: {
    percent: number;
    readyForVerification: boolean;
    missingRequired: { key: string; label: string }[];
    missingOptional: { key: string; label: string }[];
    checks: VerificationCheck[];
  };
  documents: VerificationDocument[];
  history: {
    event: string;
    status: string;
    note?: string;
    actorName?: string;
    at: string;
  }[];
}

function formatDate(value?: string | null) {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
}

function statusText(status: VerificationSummary['status']) {
  switch (status) {
    case 'approved': return 'Verified';
    case 'pending': return 'Under review';
    case 'rejected': return 'Rejected';
    case 'more_info_requested': return 'More information required';
  }
}

export default function WorkerVerificationScreen() {
  const { session } = useAuth();
  const token = session?.role === 'worker' ? session.token : undefined;

  const [summary, setSummary] = useState<VerificationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState('aadhaar');
  const [error, setError] = useState('');

  const loadVerification = useCallback(async (refresh = false) => {
    if (!token) {
      setError('Please sign in as a worker.');
      setLoading(false);
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const response = await api.get<VerificationSummary>(
        '/workers/verification',
        token,
      );
      setSummary(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load verification.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadVerification();
  }, [loadVerification]);

  const uploadDocument = async () => {
    if (!token || uploading) return;

    if ((summary?.documents?.length || 0) >= MAX_DOCUMENTS) {
      Alert.alert('Upload limit reached', 'You can upload up to 8 documents.');
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'image/jpeg',
          'image/png',
          'image/webp',
          'application/pdf',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];

      if (!file.size || file.size <= 0) {
        Alert.alert('Invalid file', 'The selected file is empty.');
        return;
      }

      if (file.size > MAX_BYTES) {
        Alert.alert('File too large', 'Choose a file that is 5 MB or smaller.');
        return;
      }

      const mimeType = (file.mimeType || '').toLowerCase();
      const extension = file.name.split('.').pop()?.toLowerCase() || '';

      const detectedType =
        mimeType === 'image/jpeg' || ['jpg', 'jpeg'].includes(extension)
          ? 'image/jpeg'
          : mimeType === 'image/png' || extension === 'png'
            ? 'image/png'
            : mimeType === 'image/webp' || extension === 'webp'
              ? 'image/webp'
              : mimeType === 'application/pdf' || extension === 'pdf'
                ? 'application/pdf'
                : '';

      if (!detectedType) {
        Alert.alert('Unsupported file', 'Choose a JPG, PNG, WebP or PDF file.');
        return;
      }

      setUploading(true);
      setError('');

      const base64 = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const selectedDocument = DOCUMENT_TYPES.find(
        (item) => item.key === selectedType,
      );

      await api.post(
        '/workers/verification/documents',
        {
          docType: selectedType,
          title: selectedDocument?.label || 'Verification document',
          filename: file.name,
          fileDataUrl: `data:${detectedType};base64,${base64}`,
        },
        token,
      );

      Alert.alert('Uploaded', 'Your verification document was uploaded.');
      await loadVerification(true);
    } catch (err) {
      Alert.alert(
        'Upload failed',
        err instanceof Error ? err.message : 'Could not upload the document.',
      );
    } finally {
      setUploading(false);
    }
  };

  const deleteDocument = (document: VerificationDocument) => {
    Alert.alert(
      'Remove document',
      `Remove "${document.title}" from your verification documents?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (!token || deletingId) return;

            setDeletingId(document.id);
            setError('');

            try {
              await api.delete(
                `/workers/verification/documents/${encodeURIComponent(document.id)}`,
                token,
              );
              await loadVerification(true);
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : 'Could not remove document.',
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const submitForReview = () => {
    if (!summary?.completeness.readyForVerification) {
      Alert.alert(
        'Profile incomplete',
        'Complete all required profile information before submitting.',
      );
      return;
    }

    if (!summary.documents.length) {
      Alert.alert(
        'Documents required',
        'Upload at least one verification document before submitting.',
      );
      return;
    }

    Alert.alert(
      'Submit verification',
      'Submit your profile and documents for admin review?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            if (!token || submitting) return;

            setSubmitting(true);
            setError('');

            try {
              const response = await api.post<VerificationSummary>(
                '/workers/verification/submit',
                {},
                token,
              );

              setSummary(response);
              Alert.alert(
                'Submitted',
                'Your verification request has been submitted.',
              );
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : 'Could not submit verification.',
              );
            } finally {
              setSubmitting(false);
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
        <Text style={styles.muted}>Loading verification...</Text>
      </View>
    );
  }

  const percent = Math.max(
    0,
    Math.min(100, summary?.completeness.percent || 0),
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadVerification(true)}
          tintColor={Colors.light.primary}
        />
      }
    >
      <Text style={styles.heading}>Profile Verification</Text>
      <Text style={styles.muted}>
        Upload your documents and track your verification status.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.statusCard}>
        <Text style={styles.statusCaption}>CURRENT STATUS</Text>
        <Text style={styles.statusTitle}>
          {summary?.verified ? '✓ Verified' : summary ? statusText(summary.status) : 'Not submitted'}
        </Text>
        <Text style={styles.statusDescription}>
          {summary?.verified
            ? 'Your worker profile is verified.'
            : summary?.status === 'pending' && summary.submitted
              ? 'Your documents are awaiting admin review.'
              : summary?.status === 'more_info_requested'
                ? 'Admin has requested additional information or corrections.'
                : summary?.status === 'rejected'
                  ? 'Review the reason below, make corrections and resubmit.'
                  : 'Complete your profile and upload your verification documents.'}
        </Text>
        {summary?.rejectionReason ? (
          <Text style={styles.reviewNote}>
            Admin reason: {summary.rejectionReason}
          </Text>
        ) : null}
        {summary?.notes ? (
          <Text style={styles.reviewNote}>Admin note: {summary.notes}</Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile completeness</Text>
        <View style={styles.progressHeader}>
          <Text style={styles.progressValue}>{percent}%</Text>
          <Text style={styles.muted}>Completed</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${percent}%` }]} />
        </View>

        {summary?.completeness.checks?.map((check) => (
          <View key={check.key} style={styles.checkRow}>
            <Text style={styles.checkIcon}>{check.done ? '✓' : '○'}</Text>
            <Text style={styles.checkLabel}>{check.label}</Text>
            <Text style={styles.requiredLabel}>
              {check.required ? 'Required' : 'Optional'}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upload documents</Text>
        <Text style={styles.muted}>
          Accepted formats: JPG, PNG, WebP and PDF. Maximum 5 MB per file.
        </Text>

        <Text style={styles.label}>Document type</Text>
        <View style={styles.typeList}>
          {DOCUMENT_TYPES.map((item) => (
            <TouchableOpacity
              key={item.key}
              onPress={() => setSelectedType(item.key)}
              style={[
                styles.typeButton,
                selectedType === item.key && styles.selectedType,
              ]}
            >
              <Text
                style={[
                  styles.typeText,
                  selectedType === item.key && styles.selectedTypeText,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.uploadButton,
            (uploading || (summary?.documents.length || 0) >= MAX_DOCUMENTS) &&
              styles.disabledButton,
          ]}
          onPress={uploadDocument}
          disabled={
            uploading || (summary?.documents.length || 0) >= MAX_DOCUMENTS
          }
        >
          {uploading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>＋ Choose and Upload Document</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.helper}>
          {summary?.documents.length || 0} of {MAX_DOCUMENTS} documents uploaded.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your documents</Text>

        {summary?.documents?.length ? (
          summary.documents.map((document) => (
            <View key={document.id} style={styles.documentRow}>
              <View style={styles.documentInfo}>
                <Text style={styles.documentTitle}>{document.title}</Text>
                <Text style={styles.muted}>{document.filename}</Text>
                <Text style={styles.documentDate}>
                  Uploaded {formatDate(document.uploadedAt)}
                </Text>
                <Text style={styles.documentStatus}>
                  {document.status === 'approved'
                    ? '✓ Approved'
                    : document.status === 'reupload_requested'
                      ? 'Re-upload requested'
                      : 'Submitted'}
                </Text>
                {document.reviewNote ? (
                  <Text style={styles.reviewNote}>{document.reviewNote}</Text>
                ) : null}
              </View>

              <TouchableOpacity
                onPress={() => deleteDocument(document)}
                disabled={deletingId === document.id}
                style={styles.removeButton}
              >
                {deletingId === document.id ? (
                  <ActivityIndicator size="small" color={Colors.light.danger} />
                ) : (
                  <Text style={styles.removeText}>Remove</Text>
                )}
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <Text style={styles.muted}>No documents uploaded yet.</Text>
        )}
      </View>

      {summary?.completeness.missingRequired?.length ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Required information missing</Text>
          {summary.completeness.missingRequired.map((item) => (
            <Text key={item.key} style={styles.missingItem}>
              • {item.label}
            </Text>
          ))}
          <Text style={styles.helper}>
            Update these details in your Worker Profile.
          </Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verification history</Text>
        {summary?.history?.length ? (
          summary.history.map((item, index) => (
            <View key={`${item.event}-${index}`} style={styles.historyRow}>
              <View style={styles.historyDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.historyTitle}>
                  {item.event.replace(/_/g, ' ')}
                </Text>
                <Text style={styles.muted}>
                  {formatDate(item.at)}
                  {item.actorName ? ` • ${item.actorName}` : ''}
                </Text>
                {item.note ? (
                  <Text style={styles.reviewNote}>{item.note}</Text>
                ) : null}
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.muted}>No verification activity yet.</Text>
        )}
      </View>

      {!summary?.verified && summary?.status !== 'pending' ? (
        <TouchableOpacity
          style={[
            styles.submitButton,
            (!summary?.completeness.readyForVerification ||
              !summary.documents.length ||
              submitting) && styles.disabledButton,
          ]}
          onPress={submitForReview}
          disabled={
            !summary?.completeness.readyForVerification ||
            !summary.documents.length ||
            submitting
          }
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Submit for Verification</Text>
          )}
        </TouchableOpacity>
      ) : null}

      <Text style={styles.footer}>
        Last submitted: {formatDate(summary?.submittedAt)}
        {'\n'}
        Last reviewed: {formatDate(summary?.reviewedAt)}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, paddingBottom: 110 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '800',
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },
  statusCard: {
    backgroundColor: Colors.light.primaryLight,
    borderRadius: Radius.xl,
    padding: Spacing.four,
    marginTop: Spacing.four,
    marginBottom: Spacing.three,
  },
  statusCaption: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statusTitle: {
    color: Colors.light.text,
    fontSize: 21,
    fontWeight: '800',
    marginTop: Spacing.two,
  },
  statusDescription: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: Spacing.two,
  },
  reviewNote: {
    color: Colors.light.danger,
    fontSize: 12,
    marginTop: Spacing.two,
    lineHeight: 18,
  },
  section: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.xl,
    padding: Spacing.four,
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: Spacing.three,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  progressValue: {
    color: Colors.light.primary,
    fontSize: 23,
    fontWeight: '800',
  },
  progressTrack: {
    height: 9,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.surfaceSecondary,
    overflow: 'hidden',
    marginBottom: Spacing.four,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.full,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  checkIcon: {
    color: Colors.light.success,
    fontSize: 17,
    width: 27,
    fontWeight: '800',
  },
  checkLabel: { flex: 1, color: Colors.light.text, fontSize: 12 },
  requiredLabel: { color: Colors.light.textMuted, fontSize: 10 },
  label: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  typeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  typeButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  selectedType: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primaryLight,
  },
  typeText: { color: Colors.light.textSecondary, fontSize: 12 },
  selectedTypeText: { color: Colors.light.primary, fontWeight: '700' },
  uploadButton: {
    backgroundColor: Colors.light.primary,
    minHeight: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.four,
    padding: Spacing.three,
  },
  buttonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  helper: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: Spacing.two,
  },
  documentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  documentInfo: { flex: 1 },
  documentTitle: {
    color: Colors.light.text,
    fontWeight: '700',
    fontSize: 13,
  },
  documentDate: {
    color: Colors.light.textMuted,
    fontSize: 10,
    marginTop: 4,
  },
  documentStatus: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  removeButton: {
    padding: Spacing.two,
    marginLeft: Spacing.two,
  },
  removeText: {
    color: Colors.light.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  missingItem: {
    color: Colors.light.danger,
    fontSize: 13,
    marginBottom: Spacing.two,
  },
  historyRow: { flexDirection: 'row', paddingVertical: Spacing.two },
  historyDot: {
    width: 9,
    height: 9,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.primary,
    marginTop: 5,
    marginRight: Spacing.three,
  },
  historyTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  submitButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  disabledButton: { opacity: 0.45 },
  error: {
    color: Colors.light.danger,
    backgroundColor: Colors.light.dangerLight,
    padding: Spacing.three,
    borderRadius: Radius.md,
    marginTop: Spacing.three,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: Spacing.four,
  },
});
