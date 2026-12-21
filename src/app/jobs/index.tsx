import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { jobService } from '../../services/jobService';
import type { Job } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function PublicJobsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const list = await jobService.listJobs(token);
      setJobs(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load jobs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter((j) => {
      const hay = [
        localized(j.jobTitle),
        j.title,
        j.companyName,
        localized(j.location),
        localized(j.skills),
        j.category,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [jobs, search]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Browse Jobs</Text>
      </View>

      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search title, skill, or location..."
          placeholderTextColor={Colors.light.textMuted}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => void loadJobs()}>
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void loadJobs(true)} />
          }
          ListEmptyComponent={
            <View style={styles.card}>
              <Text style={styles.meta}>No matching jobs found.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/jobs/${item._id}` as never)}
            >
              <Text style={styles.jobTitle}>{localized(item.jobTitle) || item.title || 'Job'}</Text>
              <Text style={styles.company}>{item.companyName || 'Employer'}</Text>
              <Text style={styles.meta}>
                {localized(item.location) || 'Location N/A'} • ₹{item.salary ?? 'N/A'}
                {item.salaryUnit ? ` / ${item.salaryUnit}` : ''}
              </Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.four, paddingBottom: 8 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  searchBox: { paddingHorizontal: Spacing.four, paddingBottom: 8 },
  searchInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.light.surface,
    fontSize: 14,
    color: Colors.light.text,
  },
  listContent: { padding: Spacing.four, gap: 10 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.six, gap: 12 },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 4,
  },
  jobTitle: { fontSize: 16, fontWeight: '800', color: Colors.light.text },
  company: { fontSize: 13, fontWeight: '600', color: Colors.light.primary },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700' },
  errorText: { color: Colors.light.danger, fontSize: 13, textAlign: 'center' },
});
