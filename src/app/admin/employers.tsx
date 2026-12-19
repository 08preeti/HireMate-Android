import React, { useCallback, useEffect, useState } from 'react';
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
import { router } from 'expo-router';

import { adminAuth } from '../../services/adminAuth';

interface Employer {
  id: string;
  companyName: string;
  email: string;
  jobCount: number;
  activeJobs: number;
  applicationCount: number;
  completedWork: number;
  createdAt: string;
}

export default function AdminEmployersScreen() {
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadEmployers = useCallback(
    async (nextPage = 1, refresh = false) => {
      try {
        setError('');

        if (refresh) setRefreshing(true);
        else setLoading(true);

        const response = await adminAuth.listEmployers({
          page: nextPage,
          limit: 20,
          search: submittedSearch,
          sort: 'newest',
        });

        setEmployers(response.employers ?? []);
        setPage(response.pagination?.page ?? nextPage);
        setPages(response.pagination?.totalPages ?? 1);
        setTotal(response.pagination?.total ?? 0);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load employers.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [submittedSearch],
  );

  useEffect(() => {
    loadEmployers(1);
  }, [loadEmployers]);

  const formatDate = (value: string) => {
    if (!value) return 'Not available';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Not available';

    return date.toLocaleDateString();
  };

  const renderEmployer = ({ item }: { item: Employer }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.companyName?.charAt(0)?.toUpperCase() || 'E'}
          </Text>
        </View>

        <View style={styles.companyInfo}>
          <Text style={styles.companyName}>
            {item.companyName || 'Unnamed company'}
          </Text>
          <Text style={styles.location}>
            {item.email || 'Email not provided'}
          </Text>
        </View>

        <Text style={[styles.status, styles.active]}>
          Registered
        </Text>
      </View>

      <View style={styles.divider} />

      <Text style={styles.detail}>
        Email: {item.email || 'Not provided'}
      </Text>
      <Text style={styles.detail}>
        Registered: {formatDate(item.createdAt)}
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{item.jobCount ?? 0}</Text>
          <Text style={styles.statLabel}>Total jobs</Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statValue}>{item.activeJobs ?? 0}</Text>
          <Text style={styles.statLabel}>Active jobs</Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {item.applicationCount ?? 0}
          </Text>
          <Text style={styles.statLabel}>Applications</Text>
        </View>
      </View>

      <View style={styles.verificationRow}>
        <Text style={styles.verificationText}>
          Completed work: {item.completedWork ?? 0}
        </Text>
      </View>

      <Pressable
        style={styles.detailsButton}
        onPress={() => router.push(`/admin/employers/${item.id}`)}
      >
        <Text style={styles.detailsButtonText}>
          View employer details
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.title}>Employers</Text>
          <Text style={styles.subtitle}>Manage registered companies</Text>
        </View>

        <Pressable
          onPress={() => router.replace('/admin/dashboard')}
          style={styles.homeButton}
        >
          <Text style={styles.homeText}>Home</Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total employers</Text>
        <Text style={styles.summaryValue}>{total}</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search company or email"
          placeholderTextColor="#9CA3AF"
          style={styles.searchInput}
          returnKeyType="search"
          onSubmitEditing={() => setSubmittedSearch(search.trim())}
        />

        <Pressable
          style={styles.searchButton}
          onPress={() => setSubmittedSearch(search.trim())}
        >
          <Text style={styles.searchButtonText}>Search</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.messageContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => loadEmployers(page)}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : loading ? (
        <ActivityIndicator
          size="large"
          color="#006491"
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={employers}
          keyExtractor={(item) => item.id}
          renderItem={renderEmployer}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadEmployers(1, true)}
              colors={['#006491']}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No employers found.</Text>
          }
          ListFooterComponent={
            <View style={styles.pagination}>
              <Pressable
                disabled={page <= 1}
                onPress={() => loadEmployers(page - 1)}
                style={[styles.pageButton, page <= 1 && styles.disabled]}
              >
                <Text style={styles.pageButtonText}>Previous</Text>
              </Pressable>

              <Text style={styles.pageText}>
                Page {page} of {pages}
              </Text>

              <Pressable
                disabled={page >= pages}
                onPress={() => loadEmployers(page + 1)}
                style={[styles.pageButton, page >= pages && styles.disabled]}
              >
                <Text style={styles.pageButtonText}>Next</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 55,
    paddingBottom: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: { width: 38, justifyContent: 'center' },
  backText: { fontSize: 34, color: '#006491' },
  headerInfo: { flex: 1, marginLeft: 8 },
  title: { fontSize: 21, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 12, color: '#6B7280', marginTop: 3 },
  homeButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#E8F4F8',
    borderRadius: 8,
  },
  homeText: { color: '#006491', fontWeight: '600' },
  summaryCard: {
    margin: 16,
    padding: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryLabel: { color: '#6B7280', fontSize: 13 },
  summaryValue: {
    color: '#111827',
    fontSize: 27,
    fontWeight: '700',
    marginTop: 5,
  },
  searchRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: 46,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 9,
    paddingHorizontal: 12,
    color: '#111827',
  },
  searchButton: {
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#006491',
    borderRadius: 9,
  },
  searchButtonText: { color: '#FFFFFF', fontWeight: '600' },
  listContent: { paddingHorizontal: 16, paddingBottom: 35 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 15,
    marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#E8F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#006491', fontSize: 18, fontWeight: '700' },
  companyInfo: { flex: 1, marginLeft: 11 },
  companyName: { color: '#111827', fontSize: 15, fontWeight: '700' },
  location: { color: '#6B7280', fontSize: 12, marginTop: 3 },
  status: {
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  active: { color: '#166534', backgroundColor: '#DCFCE7' },
  suspended: { color: '#991B1B', backgroundColor: '#FEE2E2' },
  pending: { color: '#92400E', backgroundColor: '#FEF3C7' },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 13,
  },
  detail: { color: '#4B5563', fontSize: 13, marginBottom: 7 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 9 },
  stat: {
    flex: 1,
    padding: 11,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  statValue: { color: '#006491', fontSize: 18, fontWeight: '700' },
  statLabel: { color: '#6B7280', fontSize: 10, marginTop: 3 },
  verificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 13,
  },
  verificationText: { color: '#4B5563', fontSize: 11 },
  reviewCount: { color: '#6B7280', fontSize: 11 },
  detailsButton: {
    marginTop: 14,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#E8F4F8',
    borderRadius: 8,
  },
  detailsButtonText: { color: '#006491', fontWeight: '700', fontSize: 12 },
  loader: { marginTop: 45 },
  emptyText: { textAlign: 'center', color: '#6B7280', marginTop: 35 },
  messageContainer: { padding: 20, alignItems: 'center' },
  errorText: { color: '#B91C1C', textAlign: 'center' },
  retryText: { color: '#006491', fontWeight: '700', marginTop: 12 },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  pageButton: {
    backgroundColor: '#006491',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
  },
  disabled: { opacity: 0.4 },
  pageButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 12 },
  pageText: { color: '#4B5563', fontSize: 12 },
});