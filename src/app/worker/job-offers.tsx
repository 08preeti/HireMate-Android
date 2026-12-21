import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { confirmAction } from '../../utils/confirm';
import type { Application } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function WorkerJobOffersScreen() {
  const router = useRouter();
  const { token, worker } = useAuth();
  const { L } = useLanguage();

  const [offers, setOffers] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadOffers = useCallback(async (isRefresh = false) => {
    if (!token || !worker?.phone) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const list = await api.get<Application[]>(
        `/workers/my-jobs/${encodeURIComponent(worker.phone)}`,
        token,
      );
      const pendingOffers = (Array.isArray(list) ? list : []).filter(
        (a) => a.status === 'accepted' || a.status === 'offered',
      );
      setOffers(pendingOffers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load job offers.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone]);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  const handleRespond = (id: string, response: 'accepted' | 'declined') => {
    if (!token) return;
    const title = response === 'accepted' ? L('Confirm Offer?', 'ऑफर पक्का करें?', 'ऑफर निश्चित करायची?') : L('Decline Offer?', 'ऑफर अस्वीकार करें?', 'ऑफर नाकारायची?');
    const msg = response === 'accepted'
      ? L('Confirming commits you to this job.', 'पक्का करने के बाद यह काम आपका होगा।', 'निश्चित केल्यावर हे काम तुमचे होईल.')
      : L('Are you sure you want to decline this offer?', 'क्या आप यह ऑफर अस्वीकार करना चाहते हैं?', 'तुम्हाला ही ऑफर नाकारायची आहे का?');

    confirmAction(title, msg, async () => {
      setBusyId(id);
      try {
        await applicationService.respondToOffer(token, id, response);
        Alert.alert('Updated', response === 'accepted' ? 'Offer confirmed! Check Active Work.' : 'Offer declined.');
        await loadOffers(true);
      } catch (err) {
        Alert.alert('Error', err instanceof Error ? err.message : 'Could not update offer.');
      } finally {
        setBusyId(null);
      }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadOffers(true)} />}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← {L('Back', 'वापस', 'मागे')}</Text>
          </Pressable>
          <Text style={styles.title}>{L('Job Offers', 'जॉब ऑफर', 'जॉब ऑफर')}</Text>
        </View>
        <Text style={styles.subtitle}>
          {L('Employers who accepted your application. Confirm the offer to take the job.', 'जिन नियोक्ताओं ने आपका आवेदन स्वीकार किया। काम लेने के लिए ऑफर पक्का करें।', 'ज्या मालकांनी तुमचा अर्ज स्वीकारला. काम घेण्यासाठी ऑफर निश्चित करा.')}
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadOffers()}>
              <Text style={styles.primaryBtnText}>{L('Retry', 'पुनः प्रयास करें', 'पुन्हा प्रयत्न करा')}</Text>
            </Pressable>
          </View>
        ) : offers.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyTitle}>{L('No offers waiting for you.', 'आपके लिए कोई ऑफर नहीं है।', 'तुमच्यासाठी कोणतीही ऑफर नाही.')}</Text>
            <Text style={styles.meta}>
              {L('When an employer accepts your application, the offer appears here.', 'जब नियोक्ता आपका आवेदन स्वीकारेगा, ऑफर यहाँ दिखेगा।', 'मालकाने अर्ज स्वीकारल्यावर ऑफर येथे दिसेल.')}
            </Text>
            <Pressable style={styles.secondaryBtn} onPress={() => router.push('/worker/my-applications' as never)}>
              <Text style={styles.secondaryBtnText}>{L('View my applications', 'मेरे आवेदन देखें', 'माझे अर्ज पहा')}</Text>
            </Pressable>
          </View>
        ) : (
          offers.map((offer) => (
            <View key={offer._id} style={styles.card}>
              <Text style={styles.jobTitle}>{localized(offer.job?.jobTitle) || offer.job?.title || 'Job'}</Text>
              <Text style={styles.company}>{offer.job?.companyName || 'Employer'}</Text>
              <Text style={styles.meta}>
                {localized(offer.job?.location)} • ₹{offer.job?.salary ?? 'N/A'}{offer.job?.salaryUnit ? ` / ${offer.job.salaryUnit}` : ''}
              </Text>
              <View style={styles.btnRow}>
                <Pressable
                  style={[styles.primaryBtn, { flex: 1 }]}
                  disabled={busyId === offer._id}
                  onPress={() => handleRespond(offer._id, 'accepted')}
                >
                  <Text style={styles.primaryBtnText}>{L('Confirm Offer', 'ऑफर पक्का करें', 'ऑफर निश्चित करा')}</Text>
                </Pressable>
                <Pressable
                  style={[styles.dangerBtn, { flex: 1 }]}
                  disabled={busyId === offer._id}
                  onPress={() => handleRespond(offer._id, 'declined')}
                >
                  <Text style={styles.dangerBtnText}>{L('Decline', 'अस्वीकार', 'नाकारा')}</Text>
                </Pressable>
              </View>
              <Pressable onPress={() => router.push(`/worker/my-jobs/${offer._id}` as never)}>
                <Text style={styles.link}>{L('View details →', 'विवरण देखें →', 'तपशील पहा →')}</Text>
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.three },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 21, fontWeight: '800', color: Colors.light.text },
  subtitle: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  jobTitle: { fontSize: 17, fontWeight: '800', color: Colors.light.text },
  company: { fontSize: 14, fontWeight: '600', color: Colors.light.primary },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  primaryBtn: { backgroundColor: Colors.light.primary, paddingVertical: 12, borderRadius: Radius.md, alignItems: 'center' },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 13 },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.light.primary, paddingVertical: 12, borderRadius: Radius.md, alignItems: 'center' },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 13 },
  dangerBtn: { borderWidth: 1, borderColor: Colors.light.danger, paddingVertical: 12, borderRadius: Radius.md, alignItems: 'center' },
  dangerBtnText: { color: Colors.light.danger, fontWeight: '700', fontSize: 13 },
  link: { fontSize: 13, fontWeight: '700', color: Colors.light.primary, marginTop: 4 },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
