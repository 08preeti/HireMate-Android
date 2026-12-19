
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

type Point = { date: string; value: number };

type AnalyticsData = {
  range: { from: string; to: string; days: number };
  series: {
    workers: Point[];
    employers: Point[];
    jobs: Point[];
    applications: Point[];
    growth: {
      date: string;
      workers: number;
      employers: number;
      jobs: number;
    }[];
  };
  categories: { name: string; value: number }[];
  locations: { name: string; value: number }[];
  applicationFunnel: { name: string; value: number }[];
  workStatuses: { name: string; value: number }[];
  conversion: {
    totalApplications: number;
    hired: number;
    hiredRate: number;
    workStarted: number;
    completed: number;
    completionRate: number;
  };
  revenue: {
    available: false;
    message: string;
  };
  demoData: false;
};

function dateString(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - (days - 1));
  return dateString(date);
}

function titleCase(value: string) {
  return value
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatNumber(value: number) {
  return Number(value || 0).toLocaleString();
}

export default function AdminAnalyticsScreen() {
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(dateString(new Date()));
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    if (!from || !to) {
      setError('Choose both dates.');
      return;
    }

    if (from > to) {
      setError('The start date must be before the end date.');
      return;
    }

    if (to > dateString(new Date())) {
      setError('The end date cannot be in the future.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.getAnalytics({ from, to });
      setData(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load analytics.',
      );
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const applyPreset = (days: number) => {
    setFrom(daysAgo(days));
    setTo(dateString(new Date()));
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <Text style={styles.heading}>Analytics</Text>
        <Text style={styles.subtitle}>
          Live platform analytics calculated from actual HireMate records.
        </Text>

        <View style={styles.filterCard}>
          <Text style={styles.cardTitle}>Reporting period</Text>

          <View style={styles.presets}>
            {[7, 30, 90].map((days) => {
              const active =
                from === daysAgo(days) &&
                to === dateString(new Date());

              return (
                <Pressable
                  key={days}
                  onPress={() => applyPreset(days)}
                  style={[
                    styles.presetButton,
                    active && styles.presetActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      active && styles.presetTextActive,
                    ]}
                  >
                    {days} days
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>From</Text>
          <TextInput
            style={styles.input}
            value={from}
            onChangeText={setFrom}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Colors.light.textMuted}
          />

          <Text style={styles.label}>To</Text>
          <TextInput
            style={styles.input}
            value={to}
            onChangeText={setTo}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Colors.light.textMuted}
          />

          <Pressable
            style={styles.applyButton}
            onPress={loadAnalytics}
            disabled={loading}
          >
            <Text style={styles.applyText}>
              {loading ? 'Loading...' : 'Apply date range'}
            </Text>
          </Pressable>
        </View>

        {loading && !data ? (
          <View style={styles.loading}>
            <ActivityIndicator
              size="large"
              color={Colors.light.primary}
            />
            <Text style={styles.muted}>Loading analytics...</Text>
          </View>
        ) : error && !data ? (
          <View style={styles.emptyCard}>
            <Text style={styles.error}>{error}</Text>
            <Pressable
              style={styles.applyButton}
              onPress={loadAnalytics}
            >
              <Text style={styles.applyText}>Retry</Text>
            </Pressable>
          </View>
        ) : data ? (
          <>
            {error ? (
              <Text style={styles.error}>{error}</Text>
            ) : null}

            <View style={styles.rangeInfo}>
              <Text style={styles.rangeInfoText}>
                Showing {data.range.days} days of platform activity
              </Text>
              <Text style={styles.rangeDates}>
                {data.range.from.slice(0, 10)} — {data.range.to.slice(0, 10)}
              </Text>
            </View>

            <Text style={styles.sectionHeading}>
              Application conversion
            </Text>

            <View style={styles.statsGrid}>
              <StatCard
                label="Applications"
                value={formatNumber(data.conversion.totalApplications)}
                hint="Total in selected range"
              />
              <StatCard
                label="Hired rate"
                value={`${data.conversion.hiredRate}%`}
                hint={`${formatNumber(data.conversion.hired)} hired`}
              />
              <StatCard
                label="Work started"
                value={formatNumber(data.conversion.workStarted)}
                hint="Active + completed"
              />
              <StatCard
                label="Completion rate"
                value={`${data.conversion.completionRate}%`}
                hint={`${formatNumber(data.conversion.completed)} completed`}
              />
            </View>

            <Text style={styles.sectionHeading}>
              Daily activity
            </Text>

            <TrendCard
              title="Applications created"
              points={data.series.applications}
            />
            <TrendCard
              title="Workers registered"
              points={data.series.workers}
            />
            <TrendCard
              title="Employers registered"
              points={data.series.employers}
            />
            <TrendCard
              title="Jobs created"
              points={data.series.jobs}
            />

            <Text style={styles.sectionHeading}>
              Platform breakdown
            </Text>

            <BreakdownCard
              title="Application funnel"
              items={data.applicationFunnel}
            />
            <BreakdownCard
              title="Work status"
              items={data.workStatuses}
            />
            <BreakdownCard
              title="Job categories"
              items={data.categories}
            />
            <BreakdownCard
              title="Worker locations"
              items={data.locations}
            />

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Cumulative growth</Text>
              <Text style={styles.cardSubtitle}>
                Total workers, employers and jobs over time.
              </Text>

              <GrowthCard
                title="Workers"
                points={data.series.growth.map((point) => ({
                  date: point.date,
                  value: point.workers,
                }))}
              />
              <GrowthCard
                title="Employers"
                points={data.series.growth.map((point) => ({
                  date: point.date,
                  value: point.employers,
                }))}
              />
              <GrowthCard
                title="Jobs"
                points={data.series.growth.map((point) => ({
                  date: point.date,
                  value: point.jobs,
                }))}
              />
            </View>

            <View style={styles.revenueCard}>
              <Text style={styles.revenueTitle}>
                Revenue reporting unavailable
              </Text>
              <Text style={styles.revenueText}>
                {data.revenue.message}
              </Text>
              <Text style={styles.revenueText}>
                Revenue is not estimated or fabricated.
              </Text>
            </View>

            <Text style={styles.footer}>
              Source: HireMate production database. Demo data: disabled.
            </Text>
          </>
        ) : null}

        {loading && data ? (
          <View style={styles.refreshing}>
            <ActivityIndicator color={Colors.light.primary} />
            <Text style={styles.muted}>Updating report...</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statHint}>{hint}</Text>
    </View>
  );
}

function TrendCard({
  title,
  points,
}: {
  title: string;
  points: Point[];
}) {
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const maximum = Math.max(...points.map((point) => point.value), 1);
  const recent = points.slice(-14);

  return (
    <View style={styles.card}>
      <View style={styles.trendHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>
            {formatNumber(total)} total records
          </Text>
        </View>
        <Text style={styles.trendTotal}>{formatNumber(total)}</Text>
      </View>

      {recent.length === 0 ? (
        <Text style={styles.muted}>No activity recorded.</Text>
      ) : (
        <View style={styles.trendBars}>
          {recent.map((point) => (
            <View key={point.date} style={styles.trendColumn}>
              <Text style={styles.trendValue}>
                {point.value > 0 ? point.value : ''}
              </Text>
              <View style={styles.trendBarArea}>
                <View
                  style={[
                    styles.trendBar,
                    {
                      height: Math.max(
                        3,
                        (point.value / maximum) * 95,
                      ),
                    },
                  ]}
                />
              </View>
              <Text style={styles.trendDate}>
                {point.date.slice(5)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function BreakdownCard({
  title,
  items,
}: {
  title: string;
  items: { name: string; value: number }[];
}) {
  const maximum = Math.max(...items.map((item) => item.value), 1);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>

      {items.length === 0 ? (
        <Text style={styles.muted}>No data available.</Text>
      ) : (
        items.map((item, index) => (
          <View key={`${item.name}-${index}`} style={styles.breakdownItem}>
            <View style={styles.breakdownHeader}>
              <Text style={styles.breakdownName}>
                {titleCase(item.name)}
              </Text>
              <Text style={styles.breakdownValue}>
                {formatNumber(item.value)}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.max(
                      0,
                      Math.min(100, (item.value / maximum) * 100),
                    )}%`,
                  },
                ]}
              />
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function GrowthCard({
  title,
  points,
}: {
  title: string;
  points: Point[];
}) {
  const latest = points[points.length - 1]?.value ?? 0;
  const first = points[0]?.value ?? 0;
  const growth = latest - first;

  return (
    <View style={styles.growthRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.growthTitle}>{title}</Text>
        <Text style={styles.growthSubtitle}>
          {points.length} daily data points
        </Text>
      </View>

      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.growthValue}>
          {formatNumber(latest)}
        </Text>
        <Text
          style={[
            styles.growthChange,
            { color: growth >= 0 ? '#15803D' : '#B91C1C' },
          ]}
        >
          {growth >= 0 ? '+' : ''}
          {formatNumber(growth)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 17,
    paddingBottom: 45,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 20,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
    marginBottom: 17,
  },
  filterCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 18,
  },
  cardTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '900',
  },
  cardSubtitle: {
    color: Colors.light.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
    marginBottom: 10,
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  presetButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  presetActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  presetText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  presetTextActive: {
    color: '#FFFFFF',
  },
  label: {
    color: Colors.light.text,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 9,
    padding: 11,
    color: Colors.light.text,
    fontSize: 12,
    marginBottom: 12,
  },
  applyButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 9,
    padding: 13,
    alignItems: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  rangeInfo: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 9,
    padding: 12,
    marginBottom: 17,
  },
  rangeInfoText: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  rangeDates: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  sectionHeading: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 10,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 17,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 11,
    padding: 13,
  },
  statLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  statValue: {
    color: Colors.light.text,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 8,
  },
  statHint: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 5,
  },
  card: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 11,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendTotal: {
    color: Colors.light.primary,
    fontSize: 17,
    fontWeight: '900',
  },
  trendBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 130,
    gap: 3,
    paddingTop: 8,
  },
  trendColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  trendValue: {
    color: Colors.light.textMuted,
    fontSize: 7,
    height: 12,
  },
  trendBarArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  trendBar: {
    width: '65%',
    maxWidth: 16,
    backgroundColor: Colors.light.primary,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    minHeight: 3,
  },
  trendDate: {
    color: Colors.light.textMuted,
    fontSize: 7,
    marginTop: 5,
  },
  breakdownItem: {
    marginTop: 13,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  breakdownName: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
  },
  breakdownValue: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: 7,
    backgroundColor: Colors.light.primary,
    borderRadius: 5,
  },
  growthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  growthTitle: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '800',
  },
  growthSubtitle: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 4,
  },
  growthValue: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '900',
  },
  growthChange: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 3,
  },
  revenueCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 11,
    padding: 14,
    marginTop: 5,
  },
  revenueTitle: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 6,
  },
  revenueText: {
    color: '#92400E',
    fontSize: 10,
    lineHeight: 16,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 17,
  },
  loading: {
    alignItems: 'center',
    padding: 35,
    gap: 10,
  },
  refreshing: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 7,
  },
  emptyCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  error: {
    color: '#B91C1C',
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 10,
  },
});
