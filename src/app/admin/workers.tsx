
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

interface AdminWorker {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  skills: string[];
  experienceYears: number;
  availability: string;
  status: string;
  verificationStatus?: string;
  rating: number;
  reviewCount: number;
  registeredAt: string;
}

interface WorkersResponse {
  data: AdminWorker[];
  pagination: {
    page: number;
    pages: number;
    total: number;
    limit: number;
  };
}

export default function AdminWorkersScreen() {
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadWorkers = useCallback(async (nextPage = 1, refresh = false) => {
    try {
      setError('');

      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

const response = await adminAuth.listWorkers({
  page: nextPage,
  limit: 20,
  search: submittedSearch,
  sort: 'newest',
});

      setWorkers(response.data || []);
      setPage(response.pagination?.page || nextPage);
     setTotalPages(response.pagination?.pages || 1);
      setTotal(response.pagination?.total || 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workers.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [submittedSearch]);

  useEffect(() => {
    loadWorkers(1);
  }, [loadWorkers]);

  const renderWorker = ({ item }: { item: AdminWorker }) => (
    <View style={styles.workerCard}>
      <View style={styles.workerHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.fullName?.charAt(0)?.toUpperCase() || 'W'}
          </Text>
        </View>

        <View style={styles.workerInfo}>
          <Text style={styles.workerName}>
            {item.fullName || 'Unnamed worker'}
          </Text>
          <Text style={styles.workerLocation}>
            {[item.city, item.state].filter(Boolean).join(', ') || 'Location not provided'}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            item.status === 'suspended'
              ? styles.suspendedBadge
              : styles.activeBadge,
          ]}
        >
            <Pressable
  style={styles.viewDetailsButton}
  onPress={() => router.push(`/admin/workers/${item.id}`)}
>
  <Text style={styles.viewDetailsText}>View worker details</Text>
</Pressable>
          <Text
            style={[
              styles.statusText,
              item.status === 'suspended'
                ? styles.suspendedText
                : styles.activeText,
            ]}
          >
            {item.status || 'active'}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.detailText}>
        Phone: {item.phone || 'Not provided'}
      </Text>
      <Text style={styles.detailText}>
        Email: {item.email || 'Not provided'}
      </Text>
      <Text style={styles.detailText}>
        Experience: {item.experienceYears || 0} years
      </Text>
      <Text style={styles.detailText}>
        Verification: {item.verificationStatus || 'Not available'}
      </Text>
      <Text style={styles.detailText}>
        Completed jobs: Not available
      </Text>

      {item.skills?.length > 0 && (
        <View style={styles.skillsContainer}>
          {item.skills.map((skill, index) => (
            <View key={`${item.id}-${index}`} style={styles.skillBadge}>
              <Text style={styles.skillText}>{skill}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.ratingRow}>
        <Text style={styles.ratingText}>
          Rating: {Number(item.rating || 0).toFixed(1)} ({item.reviewCount || 0} reviews)
        </Text>
        <Text style={styles.availabilityText}>
          {item.availability || 'Availability unknown'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.title}>Workers</Text>
          <Text style={styles.subtitle}>Manage registered workers</Text>
        </View>

        <Pressable
          onPress={() => router.replace('/admin/dashboard')}
          style={styles.dashboardButton}
        >
          <Text style={styles.dashboardButtonText}>Home</Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total workers</Text>
        <Text style={styles.summaryValue}>{total}</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, phone, email or city"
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
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => loadWorkers(page)}>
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
          data={workers}
          keyExtractor={(item) => item.id}
          renderItem={renderWorker}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadWorkers(1, true)}
              colors={['#006491']}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No workers found.</Text>
          }
          ListFooterComponent={
            <View style={styles.pagination}>
              <Pressable
                disabled={page <= 1}
                onPress={() => loadWorkers(page - 1)}
                style={[styles.pageButton, page <= 1 && styles.disabledButton]}
              >
                <Text style={styles.pageButtonText}>Previous</Text>
              </Pressable>

              <Text style={styles.pageText}>
                Page {page} of {totalPages}
              </Text>

              <Pressable
                disabled={page >= totalPages}
                onPress={() => loadWorkers(page + 1)}
                style={[
                  styles.pageButton,
                  page >= totalPages && styles.disabledButton,
                ]}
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
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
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
  backButton: {
    width: 38,
    height: 38,
    justifyContent: 'center',
  },
  backText: {
    fontSize: 34,
    color: '#006491',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 8,
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3,
  },
  dashboardButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#E8F4F8',
    borderRadius: 8,
  },
  dashboardButtonText: {
    color: '#006491',
    fontWeight: '600',
  },
  summaryCard: {
    margin: 16,
    padding: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryLabel: {
    color: '#6B7280',
    fontSize: 13,
  },
  summaryValue: {
    color: '#111827',
    fontSize: 27,
    fontWeight: '700',
    marginTop: 5,
  },
  searchContainer: {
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
  searchButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 35,
  },
  workerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 15,
    marginBottom: 12,
  },
  workerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#E8F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#006491',
    fontSize: 18,
    fontWeight: '700',
  },
  workerInfo: {
    flex: 1,
    marginLeft: 11,
  },
  workerName: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
  },
  workerLocation: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 3,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: '#DCFCE7',
  },
  suspendedBadge: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  activeText: {
    color: '#166534',
  },
  suspendedText: {
    color: '#991B1B',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 13,
  },
  detailText: {
    color: '#4B5563',
    fontSize: 13,
    marginBottom: 7,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 5,
  },
  skillBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  skillText: {
    color: '#374151',
    fontSize: 11,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 13,
  },
  ratingText: {
    color: '#6B7280',
    fontSize: 11,
  },
  availabilityText: {
    color: '#006491',
    fontSize: 11,
    textTransform: 'capitalize',
  },
  loader: {
    marginTop: 45,
  },
  emptyText: {
    textAlign: 'center',
    color: '#6B7280',
    marginTop: 35,
  },
  viewDetailsButton: {
  marginTop: 14,
  paddingVertical: 11,
  alignItems: 'center',
  backgroundColor: '#E8F4F8',
  borderRadius: 8,
},
viewDetailsText: {
  color: '#006491',
  fontWeight: '700',
  fontSize: 12,
},
  errorContainer: {
    padding: 20,
    alignItems: 'center',
  },
  errorText: {
    color: '#B91C1C',
    textAlign: 'center',
  },
  retryText: {
    color: '#006491',
    fontWeight: '700',
    marginTop: 12,
  },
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
  disabledButton: {
    opacity: 0.4,
  },
  pageButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  pageText: {
    color: '#4B5563',
    fontSize: 12,
  },
});
