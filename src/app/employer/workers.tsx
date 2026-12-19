
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type Worker = {
  _id: string;
  name: string;
  skills?: string;
  location?: string;
  gender?: string;
  rating?: number;
  totalReviews?: number;
  createdAt?: string;
  busy: boolean;
};

type WorkersResponse = {
  total: number;
  workers: Worker[];
};

export default function EmployerWorkers() {
  const router = useRouter();
  const { session } = useAuth();

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'available' | 'busy'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadWorkers = useCallback(async (showLoader = true) => {
    if (!session || session.role !== 'employer') {
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);
    setError('');

    try {
      const response = await api.get<WorkersResponse>(
        '/employer/workers',
        session.token,
      );

      setWorkers(Array.isArray(response.workers) ? response.workers : []);
      setTotal(response.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load worker profiles.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session]);

  useEffect(() => {
    void loadWorkers();
  }, [loadWorkers]);

  const filteredWorkers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return workers.filter((worker) => {
      const matchesSearch =
        !query ||
        worker.name.toLowerCase().includes(query) ||
        (worker.skills ?? '').toLowerCase().includes(query) ||
        (worker.location ?? '').toLowerCase().includes(query);

      const matchesFilter =
        filter === 'all' ||
        (filter === 'busy' && worker.busy) ||
        (filter === 'available' && !worker.busy);

      return matchesSearch && matchesFilter;
    });
  }, [workers, search, filter]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading worker directory...</Text>
      </SafeAreaView>
    );
  }

  if (!session || session.role !== 'employer') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.emptyTitle}>Employer login required</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/employer/login')}
        >
          <Text style={styles.primaryButtonText}>Employer Login</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const availableCount = workers.filter((worker) => !worker.busy).length;
  const busyCount = workers.filter((worker) => worker.busy).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadWorkers(false);
            }}
            tintColor={Colors.light.primary}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HireMate</Text>
            <Text style={styles.headerSubtitle}>Worker Directory</Text>
          </View>

          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/employer/dashboard')}
          >
            <Text style={styles.backButtonText}>Dashboard</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Find Workers</Text>
        <Text style={styles.subtitle}>
          Explore worker profiles and their professional skills.
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{total}</Text>
            <Text style={styles.statLabel}>Total workers</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{availableCount}</Text>
            <Text style={styles.statLabel}>Not currently busy</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{busyCount}</Text>
            <Text style={styles.statLabel}>Currently busy</Text>
          </View>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, skill or location..."
          placeholderTextColor={Colors.light.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />

        <View style={styles.filterRow}>
          {(['all', 'available', 'busy'] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.filterButton,
                filter === item && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.activeFilterText,
                ]}
              >
                {item === 'all'
                  ? 'All'
                  : item === 'available'
                    ? 'Not busy'
                    : 'Busy'}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadWorkers()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.listHeading}>
          <Text style={styles.sectionTitle}>Worker Profiles</Text>
          <Text style={styles.resultCount}>
            {filteredWorkers.length} results
          </Text>
        </View>

        {filteredWorkers.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No workers found</Text>
            <Text style={styles.emptyDescription}>
              Try changing your search or filter.
            </Text>
          </View>
        ) : (
          filteredWorkers.map((worker) => (
            <View key={worker._id} style={styles.workerCard}>
              <View style={styles.workerHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {worker.name.charAt(0).toUpperCase()}
                  </Text>
                </View>

                <View style={styles.workerInfo}>
                  <Text style={styles.workerName}>{worker.name}</Text>
                  <Text style={styles.workerLocation}>
                    {worker.location || 'Location not provided'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.availabilityBadge,
                    worker.busy ? styles.busyBadge : styles.availableBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.availabilityText,
                      worker.busy ? styles.busyText : styles.availableText,
                    ]}
                  >
                    {worker.busy ? 'Busy' : 'Not busy'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.fieldLabel}>Skills</Text>
              <Text style={styles.skillsText}>
                {worker.skills || 'Skills not provided'}
              </Text>

              {worker.rating !== undefined ? (
                <View style={styles.ratingRow}>
                  <Text style={styles.ratingText}>
                    Rating: {Number(worker.rating).toFixed(1)} / 5
                  </Text>
                  <Text style={styles.reviewText}>
                    {worker.totalReviews ?? 0} reviews
                  </Text>
                </View>
              ) : null}
            </View>
          ))
        )}

        <Pressable
          style={styles.refreshButton}
          onPress={() => {
            setRefreshing(true);
            void loadWorkers(false);
          }}
        >
          <Text style={styles.refreshButtonText}>Refresh workers</Text>
        </Pressable>

        <Text style={styles.footer}>
          HireMate · Find work. Build your future.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 35,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  loadingText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 27,
  },
  brand: {
    color: Colors.light.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  backButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.full,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  backButtonText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: 12,
  },
  statNumber: {
    color: Colors.light.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  searchInput: {
    height: 49,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    color: Colors.light.text,
    fontSize: 13,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 14,
    marginBottom: 21,
  },
  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.surface,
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
    color: Colors.light.white,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 18,
    fontWeight: '800',
  },
  resultCount: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  workerCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  workerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.light.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  workerInfo: {
    flex: 1,
  },
  workerName: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '800',
  },
  workerLocation: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  availabilityBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  availableBadge: {
    backgroundColor: Colors.light.successLight,
  },
  busyBadge: {
    backgroundColor: Colors.light.warningLight,
  },
  availabilityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  availableText: {
    color: Colors.light.success,
  },
  busyText: {
    color: Colors.light.warning,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 14,
  },
  fieldLabel: {
    color: Colors.light.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  skillsText: {
    color: Colors.light.text,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  ratingText: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '700',
  },
  reviewText: {
    color: Colors.light.textSecondary,
    fontSize: 11,
  },
  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: 20,
  },
  emptyTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyDescription: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },
  errorCard: {
    backgroundColor: Colors.light.dangerLight,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 18,
  },
  errorText: {
    color: Colors.light.danger,
    fontSize: 13,
  },
  retryText: {
    color: Colors.light.primary,
    fontWeight: '700',
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  primaryButtonText: {
    color: Colors.light.white,
    fontWeight: '700',
  },
  refreshButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  refreshButtonText: {
    color: Colors.light.white,
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 24,
  },
});


