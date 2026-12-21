import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { applicationService } from '../../services/applicationService';
import { locationService } from '../../services/locationService';
import type { Application, TrackingResponse } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

const ACTIVE_WORK_STATUSES = new Set([
  'accepted',
  'confirmed',
  'on_the_way',
  'arrived',
  'in_progress',
  'completion_requested',
]);

export default function EmployerWorkScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [trackingMap, setTrackingMap] = useState<Record<string, TrackingResponse>>({});
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});
  const [ratingMap, setRatingMap] = useState<Record<string, { rating: string; review: string }>>({});

  const loadWork = useCallback(async (isRefresh = false) => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [liveRes, allRes] = await Promise.all([
        applicationService.getLiveApplications(token).catch(() => ({ applications: [] })),
        applicationService.getEmployerApplications(token),
      ]);
      const combined = new Map<string, Application>();
      for (const item of allRes.applications || []) combined.set(item._id, item);
      for (const item of liveRes.applications || []) combined.set(item._id, item);
      setApplications(Array.from(combined.values()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load work records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void loadWork();
  }, [loadWork]);

  const activeList = applications.filter((a) => ACTIVE_WORK_STATUSES.has(a.status));
  const completedList = applications.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled',
  );
  const shown = tab === 'active' ? activeList : completedList;

  const handleTrackWorker = async (appId: string) => {
    if (!token) return;
    setBusyId(appId);
    try {
      const tracking = await locationService.getTracking(token, appId);
      setTrackingMap((prev) => ({ ...prev, [appId]: tracking }));
    } catch (err) {
      Alert.alert(
        'Location Unavailable',
        err instanceof Error ? err.message : 'Worker location is not currently shared.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDecision = async (appId: string, decision: 'approved' | 'rejected') => {
    if (!token) return;
    const reason = (rejectReasonMap[appId] || '').trim();
    if (decision === 'rejected' && !reason) {
      Alert.alert('Reason Required', 'Please enter a reason before sending back completion.');
      return;
    }
    setBusyId(appId);
    try {
      await applicationService.decideCompletion(token, appId, decision, reason || undefined);
      Alert.alert(
        decision === 'approved' ? 'Work Completed' : 'Completion Returned',
        decision === 'approved'
          ? 'The work has been marked as completed.'
          : 'The completion request was returned to the worker.',
      );
      await loadWork(true);
    } catch (err) {
      Alert.alert('Action Failed', err instanceof Error ? err.message : 'Could not update completion.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelWork = (appId: string) => {
    if (!token) return;
    Alert.alert('Cancel Work', 'Are you sure you want to cancel this hire? The vacancy will reopen.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Hire',
        style: 'destructive',
        onPress: async () => {
          setBusyId(appId);
          try {
            await applicationService.cancelApplication(token, appId, 'Cancelled by employer');
            await loadWork(true);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Could not cancel work.');
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const handleRate = async (appId: string) => {
    if (!token) return;
    const entry = ratingMap[appId] || { rating: '5', review: '' };
    const numeric = Number(entry.rating);
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 5) {
      Alert.alert('Invalid Rating', 'Enter a rating between 1 and 5.');
      return;
    }
    setBusyId(appId);
    try {
      await applicationService.rateApplication(token, appId, {
        rating: numeric,
        review: entry.review.trim() || 'Good work',
      });
      Alert.alert('Thank you', 'Worker rating submitted.');
      await loadWork(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not submit rating.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadWork(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Work Management</Text>
        </View>

        <View style={styles.tabs}>
          <Pressable
            style={[styles.tabBtn, tab === 'active' && styles.tabBtnActive]}
            onPress={() => setTab('active')}
          >
            <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>
              Active ({activeList.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, tab === 'completed' && styles.tabBtnActive]}
            onPress={() => setTab('completed')}
          >
            <Text style={[styles.tabText, tab === 'completed' && styles.tabTextActive]}>
              Completed / Cancelled ({completedList.length})
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadWork()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : shown.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.helper}>
              {tab === 'active' ? 'No active work in progress.' : 'No completed or cancelled work yet.'}
            </Text>
          </View>
        ) : (
          shown.map((app) => {
            const track = trackingMap[app._id];
            const isBusy = busyId === app._id;
            return (
              <View key={app._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.jobTitle}>
                    {localized(app.job?.jobTitle) || app.job?.title || 'Job'}
                  </Text>
                  <Text style={styles.statusBadge}>
                    {app.status.replace(/_/g, ' ').toUpperCase()}
                  </Text>
                </View>

                <Text style={styles.workerName}>
                  Worker: {app.worker?.name || app.applicantName || 'Worker'}
                </Text>
                {app.worker?.phone || app.applicantContact ? (
                  <Text style={styles.meta}>
                    Contact: {app.worker?.phone || app.applicantContact}
                  </Text>
                ) : null}

                {tab === 'active' ? (
                  <>
                    <View style={styles.rowGap}>
                      <Pressable
                        style={[styles.secondaryBtn, { flex: 1 }]}
                        onPress={() => void handleTrackWorker(app._id)}
                        disabled={isBusy}
                      >
                        <Text style={styles.secondaryBtnText}>Check Live Location</Text>
                      </Pressable>
                      <Pressable
                        style={styles.dangerBtn}
                        onPress={() => handleCancelWork(app._id)}
                        disabled={isBusy}
                      >
                        <Text style={styles.dangerBtnText}>Cancel</Text>
                      </Pressable>
                    </View>

                    {track ? (
                      <View style={styles.trackBox}>
                        {track.sharing && track.location ? (
                          <>
                            <Text style={styles.trackTitle}>
                              Live GPS {track.stale ? '(Stale)' : '(Active)'}
                            </Text>
                            <Text style={styles.meta}>
                              {track.location.lat.toFixed(5)}, {track.location.lng.toFixed(5)}
                              {track.location.updatedAt
                                ? ` • Updated ${new Date(track.location.updatedAt).toLocaleTimeString()}`
                                : ''}
                            </Text>
                            <Pressable
                              onPress={() =>
                                void Linking.openURL(
                                  `https://www.google.com/maps/search/?api=1&query=${track.location!.lat},${track.location!.lng}`,
                                )
                              }
                            >
                              <Text style={styles.link}>Open in Google Maps →</Text>
                            </Pressable>
                          </>
                        ) : (
                          <Text style={styles.meta}>
                            Worker has not enabled live location sharing.
                          </Text>
                        )}
                      </View>
                    ) : null}

                    {app.status === 'completion_requested' ? (
                      <View style={styles.completionBox}>
                        <Text style={styles.completionTitle}>Completion Requested</Text>
                        <TextInput
                          style={styles.input}
                          placeholder="Rejection reason (only if sending back)"
                          placeholderTextColor={Colors.light.textMuted}
                          value={rejectReasonMap[app._id] || ''}
                          onChangeText={(t) =>
                            setRejectReasonMap((prev) => ({ ...prev, [app._id]: t }))
                          }
                        />
                        <View style={styles.rowGap}>
                          <Pressable
                            style={[styles.primaryBtn, { flex: 1 }]}
                            onPress={() => void handleDecision(app._id, 'approved')}
                            disabled={isBusy}
                          >
                            <Text style={styles.primaryBtnText}>Approve Completion</Text>
                          </Pressable>
                          <Pressable
                            style={[styles.dangerBtn, { flex: 1 }]}
                            onPress={() => void handleDecision(app._id, 'rejected')}
                            disabled={isBusy}
                          >
                            <Text style={styles.dangerBtnText}>Send Back</Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : null}
                  </>
                ) : app.status === 'completed' && !app.rating ? (
                  <View style={styles.completionBox}>
                    <Text style={styles.completionTitle}>Rate Worker (1–5)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      maxLength={1}
                      placeholder="Rating (1-5)"
                      value={ratingMap[app._id]?.rating ?? '5'}
                      onChangeText={(t) =>
                        setRatingMap((prev) => ({
                          ...prev,
                          [app._id]: { rating: t, review: prev[app._id]?.review ?? '' },
                        }))
                      }
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Short review..."
                      value={ratingMap[app._id]?.review ?? ''}
                      onChangeText={(t) =>
                        setRatingMap((prev) => ({
                          ...prev,
                          [app._id]: { rating: prev[app._id]?.rating ?? '5', review: t },
                        }))
                      }
                    />
                    <Pressable
                      style={styles.primaryBtn}
                      onPress={() => void handleRate(app._id)}
                      disabled={isBusy}
                    >
                      <Text style={styles.primaryBtnText}>Submit Rating</Text>
                    </Pressable>
                  </View>
                ) : app.rating ? (
                  <Text style={styles.meta}>Rated: {app.rating} / 5 {app.review ? `— ${app.review}` : ''}</Text>
                ) : null}
              </View>
            );
          })
        )}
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
  tabs: { flexDirection: 'row', gap: 10 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: Colors.light.text },
  tabTextActive: { color: Colors.light.white },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  jobTitle: { fontSize: 16, fontWeight: '800', color: Colors.light.text, flex: 1 },
  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.light.primary,
    backgroundColor: Colors.light.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  workerName: { fontSize: 14, fontWeight: '600', color: Colors.light.text },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  helper: { fontSize: 14, color: Colors.light.textSecondary },
  rowGap: { flexDirection: 'row', gap: 8, marginTop: 4 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 13 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 13 },
  dangerBtn: {
    borderWidth: 1,
    borderColor: Colors.light.danger,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  dangerBtnText: { color: Colors.light.danger, fontWeight: '700', fontSize: 13 },
  trackBox: {
    backgroundColor: Colors.light.surfaceSecondary,
    padding: Spacing.three,
    borderRadius: Radius.md,
    gap: 4,
  },
  trackTitle: { fontSize: 13, fontWeight: '700', color: Colors.light.text },
  link: { fontSize: 13, fontWeight: '700', color: Colors.light.primary, marginTop: 2 },
  completionBox: {
    backgroundColor: Colors.light.warningLight,
    padding: Spacing.three,
    borderRadius: Radius.md,
    gap: 8,
  },
  completionTitle: { fontSize: 13, fontWeight: '700', color: Colors.light.text },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: Colors.light.surface,
    color: Colors.light.text,
  },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
