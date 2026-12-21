import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { adminAuth } from '../../services/adminAuth';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Colors } from '../../constants/theme';
import { confirmAction } from '../../utils/confirm';

type DashboardData = {
  stats: {
    totalWorkers: number;
    totalEmployers: number;
    totalJobs: number;
    activeJobs: number;
    pendingJobs: number;
    totalApplications: number;
    pendingApplications: number;
    activeWork: number;
    completedWork: number;
    suspendedAccounts: number;
    suspendedWorkers: number;
    suspendedEmployers: number;
  };
  categories: { name: string; value: number }[];
  workBreakdown: { name: string; value: number }[];
  topLocations: { name: string; value: number }[];
  recent: {
    activities: {
      id: string;
      action: string;
      actorName: string;
      occurredAt: string;
    }[];
  };
  generatedAt: string;
};

function StatCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: number;
  subtitle?: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>
        {value.toLocaleString('en-IN')}
      </Text>
      {!!subtitle && (
        <Text style={styles.statSubtitle}>{subtitle}</Text>
      )}
    </View>
  );
}

function DataList({
  title,
  items,
}: {
  title: string;
  items: { name: string; value: number }[];
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {items.length === 0 ? (
        <Text style={styles.emptyText}>No data available.</Text>
      ) : (
        items.slice(0, 6).map((item, index) => (
          <View key={`${ item.name } -${ index } `} style={styles.dataRow}>
            <Text style={styles.dataName}>{item.name}</Text>
            <Text style={styles.dataValue}>
              {item.value.toLocaleString('en-IN')}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

export default function AdminDashboardScreen() {
  const { admin, status, restoreSession, signOut } = useAdminAuth();

  const [data, setData] = useState<DashboardData | null>(null);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      let currentAdmin = admin;

      if (!currentAdmin) {
        currentAdmin = await restoreSession();
      }

      if (!currentAdmin) {
        router.replace('/admin/login');
        return;
      }

      const response = await adminAuth.dashboard(days);
      setData(response.data as DashboardData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load dashboard.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [admin, days, restoreSession]);

  useEffect(() => {
    if (status === 'loading') return;
    loadDashboard();
  }, [status, loadDashboard]);

  const handleLogout = () => {
    confirmAction(
      'Sign out',
      'Are you sure you want to sign out of HireMate Admin?',
      async () => {
        await signOut();
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      },
      'Sign out',
    );
  };

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading Admin dashboard...</Text>
      </View>
    );
  }

  const stats = data?.stats;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDashboard(true)}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>HIREMATE ADMIN</Text>
          <Text style={styles.heading}>Overview</Text>
          <Text style={styles.welcome}>
            Welcome, {admin?.name || 'Administrator'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.rangeRow}>
        {([7, 30, 90] as const).map((range) => (
          <TouchableOpacity
            key={range}
            onPress={() => setDays(range)}
            style={[
              styles.rangeButton,
              days === range && styles.rangeButtonActive,
            ]}
          >
            <Text
              style={[
                styles.rangeText,
                days === range && styles.rangeTextActive,
              ]}
            >
              {range} days
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadDashboard()}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.groupTitle}>Platform statistics</Text>

      <View style={styles.statsGrid}>
        <StatCard
          title="Workers"
          value={stats?.totalWorkers ?? 0}
          subtitle={`${ stats?.suspendedWorkers ?? 0 } suspended`}
        />
        <StatCard
          title="Employers"
          value={stats?.totalEmployers ?? 0}
          subtitle={`${ stats?.suspendedEmployers ?? 0 } suspended`}
        />
        <StatCard
          title="Jobs"
          value={stats?.totalJobs ?? 0}
          subtitle={`${ stats?.activeJobs ?? 0 } active`}
        />
        <StatCard
          title="Applications"
          value={stats?.totalApplications ?? 0}
          subtitle={`${ stats?.pendingApplications ?? 0 } pending`}
        />
        <StatCard
          title="Active work"
          value={stats?.activeWork ?? 0}
        />
        <StatCard
          title="Completed work"
          value={stats?.completedWork ?? 0}
        />
        <StatCard
          title="Pending jobs"
          value={stats?.pendingJobs ?? 0}
        />
        <StatCard
          title="Suspended accounts"
          value={stats?.suspendedAccounts ?? 0}
        />
      </View>

      <DataList
        title="Job categories"
        items={data?.categories ?? []}
      />

      <DataList
        title="Work breakdown"
        items={data?.workBreakdown ?? []}
      />

      <DataList
        title="Top worker locations"
        items={data?.topLocations ?? []}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent activity</Text>

        {data?.recent?.activities?.length ? (
          data.recent.activities.slice(0, 8).map((item) => (
            <View key={item.id} style={styles.activityRow}>
              <View style={styles.activityDot} />
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>
                  {item.action.replace(/_/g, ' ')}
                </Text>
                <Text style={styles.activitySubtitle}>
                  {item.actorName} ·{' '}
                  {new Date(item.occurredAt).toLocaleString()}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No recent activity.</Text>
        )}
      </View>

      <Text style={styles.footer}>
        Dashboard data is retrieved from the HireMate Admin API.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 18,
    paddingTop: 52,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginTop: 5,
  },
  welcome: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 5,
  },
  logoutButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: '#FEE2E2',
  },
  logoutText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 12,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 24,
  },
  rangeButton: {
    paddingVertical: 9,
    paddingHorizontal: 15,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rangeButtonActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  rangeText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 12,
  },
  rangeTextActive: {
    color: '#FFFFFF',
  },
  groupTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 105,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  statTitle: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    color: '#111827',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 9,
  },
  statSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 4,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 14,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dataName: {
    color: '#475569',
    fontSize: 13,
    flex: 1,
  },
  dataValue: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.primary,
    marginTop: 5,
    marginRight: 10,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  activitySubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 4,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    padding: 14,
    borderRadius: 10,
    marginBottom: 18,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
  },
  retryText: {
    color: '#1D4ED8',
    fontWeight: '700',
    marginTop: 8,
  },
  footer: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
  },
});