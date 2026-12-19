import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

type AdminJob = Awaited<
  ReturnType<typeof adminAuth.listAdminJobs>
>['data'][number];

export default function AdminJobsScreen() {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async (nextPage = page) => {
    try {
      setError('');

      const result = await adminAuth.listAdminJobs({
        page: nextPage,
        limit: 10,
        search: search.trim(),
        moderationStatus: status || undefined,
      });

      setJobs(result.data ?? []);
      setPage(result.pagination?.page ?? nextPage);
      setTotalPages(result.pagination?.totalPages ?? 1);
      setTotal(result.pagination?.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load jobs.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    setLoading(true);

    const timer = setTimeout(() => {
      loadJobs(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search, status, loadJobs]);

  const refresh = () => {
    setRefreshing(true);
    loadJobs(page);
  };

  const formatDate = (value: string) => {
    if (!value) return 'Date unavailable';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Date unavailable'
      : date.toLocaleDateString();
  };

  const formatSalary = (job: AdminJob) => {
    const minimum = job.salaryMin;
    const maximum = job.salaryMax;

    if (minimum == null && maximum == null) {
      return 'Salary not specified';
    }

    const formatAmount = (amount: number) =>
      amount.toLocaleString('en-IN');

    let amount = '';

    if (minimum != null && maximum != null) {
      amount =
        minimum === maximum
          ? formatAmount(minimum)
          : `${formatAmount(minimum)} - ${formatAmount(maximum)}`;
    } else {
      amount = formatAmount((minimum ?? maximum) as number);
    }

    return `${amount}${job.salaryPeriod ? ` / ${job.salaryPeriod}` : ''}`;
  };

  const getModerationColor = (value: string) => {
    const normalized = value?.toLowerCase();

    if (normalized === 'approved') return '#15803D';
    if (normalized === 'rejected') return '#B91C1C';
    if (normalized === 'pending') return '#B45309';

    return Colors.light.textSecondary;
  };

  if (loading && jobs.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading jobs...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.heading}>Jobs</Text>
          <Text style={styles.subtitle}>
            Review and monitor platform job listings.
          </Text>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>Total job listings</Text>
          <Text style={styles.summaryValue}>{total}</Text>
        </View>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search jobs or employers..."
          placeholderTextColor={Colors.light.textMuted}
          style={styles.search}
          autoCapitalize="none"
          returnKeyType="search"
        />

        <View style={styles.filters}>
          {[
            { label: 'All', value: '' },
            { label: 'Pending', value: 'pending' },
            { label: 'Approved', value: 'approved' },
            { label: 'Rejected', value: 'rejected' },
          ].map((item) => (
            <Pressable
              key={item.value || 'all'}
              onPress={() => setStatus(item.value)}
              style={[
                styles.filter,
                status === item.value && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  status === item.value && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => loadJobs(page)}>
              <Text style={styles.retry}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!error && jobs.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No jobs found</Text>
            <Text style={styles.muted}>
              Try changing your search or status filter.
            </Text>
          </View>
        ) : null}

        {jobs.map((job) => (
          <Pressable
            key={job.id}
            style={styles.jobCard}
            onPress={() => router.push(`/admin/jobs/${job.id}`)}
          >
            <View style={styles.cardTop}>
              <Text style={styles.jobTitle} numberOfLines={2}>
                {job.title}
              </Text>

              <Text
                style={[
                  styles.status,
                  { color: getModerationColor(job.moderationStatus) },
                ]}
              >
                {job.moderationStatus || 'Unknown'}
              </Text>
            </View>

            <Text style={styles.company}>
              {job.employer?.companyName || 'Employer unavailable'}
            </Text>

            <Text style={styles.location}>
              {job.location || 'Location not provided'}
            </Text>

            <Text style={styles.salary}>{formatSalary(job)}</Text>

            <View style={styles.details}>
              <Text style={styles.detail}>
                {job.category || 'Uncategorised'}
              </Text>
              <Text style={styles.detail}>
                {job.applicationCount ?? 0} applications
              </Text>
              <Text style={styles.detail}>
                {job.vacancies ?? 0} vacancies
              </Text>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.date}>
                Job listing
              </Text>
              <Text style={styles.viewDetails}>View details {'→'}</Text>
            </View>
          </Pressable>
        ))}

        <View style={styles.pagination}>
          <Pressable
            disabled={page <= 1}
            onPress={() => loadJobs(page - 1)}
            style={[styles.pageButton, page <= 1 && styles.disabled]}
          >
            <Text style={styles.pageButtonText}>Previous</Text>
          </Pressable>

          <Text style={styles.pageText}>
            Page {page} of {totalPages}
          </Text>

          <Pressable
            disabled={page >= totalPages}
            onPress={() => loadJobs(page + 1)}
            style={[
              styles.pageButton,
              page >= totalPages && styles.disabled,
            ]}
          >
            <Text style={styles.pageButtonText}>Next</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
    gap: 10,
  },
  header: {
    marginBottom: 18,
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 5,
  },
  summary: {
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
  },
  summaryLabel: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '800',
    marginTop: 5,
  },
  search: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.light.text,
    fontSize: 14,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 14,
  },
  filter: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  activeFilter: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  jobCard: {
    backgroundColor: Colors.light.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 15,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  jobTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  status: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  company: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.textSecondary,
    marginTop: 8,
  },
  location: {
    fontSize: 12,
    color: Colors.light.textMuted,
    marginTop: 5,
  },
  salary: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.text,
    marginTop: 7,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 13,
  },
  detail: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    backgroundColor: Colors.light.background,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 13,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  viewDetails: {
    fontSize: 12,
    color: Colors.light.primary,
    fontWeight: '700',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  pageButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
  },
  pageButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.35,
  },
  pageText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  empty: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: Colors.light.white,
    borderRadius: 14,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 7,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
  },
  retry: {
    color: '#991B1B',
    fontWeight: '800',
    marginTop: 8,
  },
});