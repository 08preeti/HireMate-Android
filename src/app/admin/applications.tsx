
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

type Application = {
  id: string;
  status: string;
  originalStatus: string;
  workStatus: string;
  appliedAt: string | null;
  worker: {
    id: string;
    fullName: string;
    city: string;
    phone: string;
  } | null;
  employer: {
    id: string;
    companyName: string;
  } | null;
  job: {
    id: string;
    title: string;
    category: string;
    location: string;
  } | null;
  workerRating: number | null;
  employerRating: number | null;
};

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Shortlisted', value: 'shortlisted' },
  { label: 'Hired', value: 'hired' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Withdrawn', value: 'withdrawn' },
];

const WORK_FILTERS = [
  { label: 'All work', value: '' },
  { label: 'Not started', value: 'not_started' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function AdminApplicationsScreen() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [workStatus, setWorkStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async (nextPage = page) => {
    try {
      setError('');

      const result = await adminAuth.listAdminApplications({
        page: nextPage,
        limit: 20,
        search: search.trim(),
        status,
        workStatus,
      });

      setApplications(result.data ?? []);
      setPage(result.pagination?.page ?? nextPage);
      setPages(result.pagination?.pages ?? 1);
      setTotal(result.pagination?.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load applications.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, status, workStatus]);

  useEffect(() => {
    setLoading(true);

    const timer = setTimeout(() => {
      loadApplications(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search, status, workStatus]);

  const refresh = () => {
    setRefreshing(true);
    loadApplications(page);
  };

  const formatDate = (value: string | null) => {
    if (!value) return 'Not available';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Not available'
      : date.toLocaleDateString();
  };

  const statusColor = (value: string) => {
    switch (value?.toLowerCase()) {
      case 'hired':
      case 'completed':
        return '#15803D';
      case 'pending':
      case 'not_started':
        return '#B45309';
      case 'rejected':
      case 'withdrawn':
      case 'cancelled':
        return '#B91C1C';
      case 'active':
        return Colors.light.primary;
      default:
        return Colors.light.textSecondary;
    }
  };

  if (loading && applications.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading applications...</Text>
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
        <Text style={styles.heading}>Applications</Text>
        <Text style={styles.subtitle}>
          Monitor applications, hiring progress and work status.
        </Text>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>Total applications</Text>
          <Text style={styles.summaryValue}>{total}</Text>
        </View>

        <TextInput
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search worker, employer, job or ID..."
          placeholderTextColor={Colors.light.textMuted}
          style={styles.search}
          autoCapitalize="none"
        />

        <Text style={styles.filterHeading}>Application status</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {STATUS_FILTERS.map((item) => (
            <Pressable
              key={item.value || 'all'}
              onPress={() => {
                setStatus(item.value);
                setPage(1);
              }}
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
        </ScrollView>

        <Text style={styles.filterHeading}>Work status</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {WORK_FILTERS.map((item) => (
            <Pressable
              key={item.value || 'all-work'}
              onPress={() => {
                setWorkStatus(item.value);
                setPage(1);
              }}
              style={[
                styles.filter,
                workStatus === item.value && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  workStatus === item.value && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => loadApplications(page)}>
              <Text style={styles.retry}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!error && applications.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No applications found</Text>
            <Text style={styles.muted}>
              Try changing your filters or search.
            </Text>
          </View>
        ) : null}

        {applications.map((application) => (
          <Pressable
            key={application.id}
            onPress={() =>
              router.push(`/admin/applications/${application.id}`)
            }
            style={styles.card}
          >
            <View style={styles.cardTop}>
              <Text style={styles.workerName}>
                {application.worker?.fullName || 'Unnamed worker'}
              </Text>
              <Text
                style={[
                  styles.status,
                  { color: statusColor(application.status) },
                ]}
              >
                {application.status}
              </Text>
            </View>

            <Text style={styles.jobTitle}>
              {application.job?.title || 'Job unavailable'}
            </Text>

            <Text style={styles.company}>
              {application.employer?.companyName || 'Unknown employer'}
            </Text>

            <View style={styles.details}>
              <Text style={styles.detail}>
                Work: {application.workStatus || 'Unknown'}
              </Text>
              <Text style={styles.detail}>
                Applied: {formatDate(application.appliedAt)}
              </Text>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.rating}>
                Worker rating: {application.workerRating ?? '—'}
              </Text>
              <Text style={styles.viewDetails}>View details →</Text>
            </View>
          </Pressable>
        ))}

        <View style={styles.pagination}>
          <Pressable
            disabled={page <= 1}
            onPress={() => loadApplications(page - 1)}
            style={[styles.pageButton, page <= 1 && styles.disabled]}
          >
            <Text style={styles.pageButtonText}>Previous</Text>
          </Pressable>

          <Text style={styles.pageText}>
            Page {page} of {pages}
          </Text>

          <Pressable
            disabled={page >= pages}
            onPress={() => loadApplications(page + 1)}
            style={[styles.pageButton, page >= pages && styles.disabled]}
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
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.light.background,
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 5,
    marginBottom: 18,
  },
  summary: {
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    padding: 18,
    marginBottom: 15,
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
    padding: 13,
    color: Colors.light.text,
    fontSize: 13,
  },
  filterHeading: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    fontWeight: '700',
    marginTop: 15,
    marginBottom: 9,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 3,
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
    fontSize: 12,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: Colors.light.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 15,
    marginTop: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  workerName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.light.text,
  },
  status: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  jobTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.light.primary,
    marginTop: 9,
  },
  company: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  detail: {
    fontSize: 11,
    color: Colors.light.textSecondary,
    backgroundColor: Colors.light.background,
    padding: 7,
    borderRadius: 7,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 12,
    paddingTop: 11,
  },
  rating: {
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  viewDetails: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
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
  pageText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  disabled: {
    opacity: 0.35,
  },
  empty: {
    alignItems: 'center',
    padding: 28,
    marginTop: 12,
    backgroundColor: Colors.light.white,
    borderRadius: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 7,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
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
