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
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import {
  reportService,
  type MyReport,
  type ReportAboutMe,
} from '../../services/reportService';

export default function WorkerReportsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [tab, setTab] = useState<'mine' | 'about'>('mine');
  const [myReports, setMyReports] = useState<MyReport[]>([]);
  const [aboutMe, setAboutMe] = useState<ReportAboutMe[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [detailText, setDetailText] = useState<Record<string, string>>({});

  const loadReports = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [mineRes, aboutRes] = await Promise.all([
        reportService.getMine(token),
        reportService.getAboutMe(token),
      ]);
      setMyReports(mineRes.reports || []);
      setAboutMe(aboutRes.reports || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleWithdraw = (id: string) => {
    if (!token) return;
    Alert.alert('Withdraw Report', 'Are you sure you want to withdraw this report?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Withdraw',
        style: 'destructive',
        onPress: async () => {
          try {
            await reportService.withdraw(token, id);
            await loadReports(true);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Could not withdraw report.');
          }
        },
      },
    ]);
  };

  const handleAddDetail = async (id: string) => {
    if (!token) return;
    const text = (detailText[id] || '').trim();
    if (!text) return;
    try {
      await reportService.addDetails(token, id, text);
      setDetailText((prev) => ({ ...prev, [id]: '' }));
      await loadReports(true);
      Alert.alert('Updated', 'Additional details added to your report.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not add details.');
    }
  };

  const handleReReview = async (id: string) => {
    if (!token) return;
    try {
      await reportService.reReview(token, id);
      await loadReports(true);
      Alert.alert('Submitted', 'Re-review requested.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not request re-review.');
    }
  };

  const handleReplyAboutMe = async (id: string) => {
    if (!token) return;
    const text = (replyText[id] || '').trim();
    if (!text) return;
    try {
      await reportService.replyAboutMe(token, id, text);
      setReplyText((prev) => ({ ...prev, [id]: '' }));
      await loadReports(true);
      Alert.alert('Sent', 'Your response has been recorded.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not send reply.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadReports(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Reports & Safety</Text>
        </View>

        <View style={styles.tabs}>
          <Pressable
            style={[styles.tabBtn, tab === 'mine' && styles.tabBtnActive]}
            onPress={() => setTab('mine')}
          >
            <Text style={[styles.tabText, tab === 'mine' && styles.tabTextActive]}>
              My Reports ({myReports.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, tab === 'about' && styles.tabBtnActive]}
            onPress={() => setTab('about')}
          >
            <Text style={[styles.tabText, tab === 'about' && styles.tabTextActive]}>
              About Me ({aboutMe.length})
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
            <Pressable style={styles.primaryBtn} onPress={() => void loadReports()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : tab === 'mine' ? (
          myReports.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.helper}>You have not submitted any reports.</Text>
            </View>
          ) : (
            myReports.map((r) => (
              <View key={r.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.ref}>{r.reference}</Text>
                  <Text style={styles.status}>{r.statusLabel || r.status}</Text>
                </View>
                <Text style={styles.subject}>{r.subjectLabel} ({r.category})</Text>
                <Text style={styles.body}>{r.description}</Text>
                {r.outcomeMessage ? (
                  <Text style={styles.outcome}>Outcome: {r.outcomeMessage}</Text>
                ) : null}

                {!r.isClosed ? (
                  <View style={styles.actionBlock}>
                    <TextInput
                      style={styles.input}
                      placeholder="Add follow-up details..."
                      placeholderTextColor={Colors.light.textMuted}
                      value={detailText[r.id] || ''}
                      onChangeText={(t) => setDetailText((prev) => ({ ...prev, [r.id]: t }))}
                    />
                    <View style={styles.rowGap}>
                      <Pressable style={styles.smallPrimary} onPress={() => void handleAddDetail(r.id)}>
                        <Text style={styles.smallPrimaryText}>Add Details</Text>
                      </Pressable>
                      <Pressable style={styles.smallDanger} onPress={() => handleWithdraw(r.id)}>
                        <Text style={styles.smallDangerText}>Withdraw</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : r.canRequestReReview ? (
                  <Pressable style={styles.smallPrimary} onPress={() => void handleReReview(r.id)}>
                    <Text style={styles.smallPrimaryText}>Request Re-Review</Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )
        ) : aboutMe.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.helper}>No reports have been filed about your account.</Text>
          </View>
        ) : (
          aboutMe.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.ref}>{r.reference}</Text>
                <Text style={styles.status}>{r.statusLabel || r.status}</Text>
              </View>
              <Text style={styles.subject}>{r.subjectLabel} ({r.category})</Text>
              {r.notices?.map((n, i) => (
                <Text key={i} style={styles.body}>• {n.message}</Text>
              ))}
              {r.reply ? (
                <Text style={styles.outcome}>Your reply: {r.reply.text}</Text>
              ) : null}
              {!r.isClosed ? (
                <View style={styles.actionBlock}>
                  <TextInput
                    style={styles.input}
                    placeholder="Write your response..."
                    placeholderTextColor={Colors.light.textMuted}
                    value={replyText[r.id] || ''}
                    onChangeText={(t) => setReplyText((prev) => ({ ...prev, [r.id]: t }))}
                  />
                  <Pressable style={styles.smallPrimary} onPress={() => void handleReplyAboutMe(r.id)}>
                    <Text style={styles.smallPrimaryText}>Send Reply</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))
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
  tabText: { fontSize: 13, fontWeight: '700', color: Colors.light.text },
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: 13, fontWeight: '800', color: Colors.light.primary },
  status: { fontSize: 12, fontWeight: '700', color: Colors.light.textSecondary },
  subject: { fontSize: 15, fontWeight: '700', color: Colors.light.text },
  body: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  outcome: { fontSize: 13, fontWeight: '600', color: Colors.light.text },
  helper: { fontSize: 14, color: Colors.light.textSecondary },
  actionBlock: { gap: 8, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: Colors.light.text,
  },
  rowGap: { flexDirection: 'row', gap: 8 },
  smallPrimary: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  smallPrimaryText: { color: Colors.light.white, fontWeight: '700', fontSize: 12 },
  smallDanger: {
    borderWidth: 1,
    borderColor: Colors.light.danger,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  smallDangerText: { color: Colors.light.danger, fontWeight: '700', fontSize: 12 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700' },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
