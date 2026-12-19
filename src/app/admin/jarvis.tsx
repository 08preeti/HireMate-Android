
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { Colors } from '../../constants/theme';
import { adminAuth } from '../../services/adminAuth';

type JarvisData = {
  rangeDays: number;
  privacy: {
    aggregateOnly: boolean;
    conversationContentExposed: boolean;
    note: string;
  };
  summary: {
    totalInteractions: number;
    failedRequests: number;
    successRate: number;
    avgResponseMs: number;
    minResponseMs: number;
    maxResponseMs: number;
  };
  daily: { date: string; interactions: number }[];
  languages: { name: string; value: number }[];
  userTypes: { name: string; value: number }[];
  inputModes: { name: string; value: number }[];
  intents: {
    name: string;
    value: number;
    successRate: number;
  }[];
  recentFailures: {
    intent: string;
    language: string;
    userType: string;
    inputMode: string;
    errorCode?: string;
    occurredAt: string;
    responseTimeMs: number;
  }[];
  historical?: {
    conversations: number;
    assistantMessages: number;
  };
  telemetryCoverage?: {
    eventsRecorded: number;
    note: string;
  };
  demoData: false;
};

const RANGES = [7, 30, 90] as const;

export default function AdminJarvisScreen() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<JarvisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.jarvisOverview(days);
      setData(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load JARVIS telemetry.',
      );
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const formatNumber = (value: number) =>
    Number(value || 0).toLocaleString();

  const formatDate = (value: string) => {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString();
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <View style={styles.header}>
          <View style={styles.orb}>
            <Text style={styles.orbText}>J</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>JARVIS</Text>
            <Text style={styles.subtitle}>
              HireMate assistant monitoring
            </Text>
          </View>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE DATA</Text>
          </View>
        </View>

        <Text style={styles.description}>
          Operational performance and usage analytics for the existing
          HireMate assistant.
        </Text>

        <View style={styles.rangeRow}>
          {RANGES.map((range) => (
            <Pressable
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
            </Pressable>
          ))}

          <Pressable
            onPress={loadData}
            style={styles.refreshButton}
            disabled={loading}
          >
            <Text style={styles.refreshText}>
              {loading ? '...' : '↻ Refresh'}
            </Text>
          </Pressable>
        </View>

        {loading && !data ? (
          <View style={styles.loading}>
            <ActivityIndicator
              size="large"
              color={Colors.light.primary}
            />
            <Text style={styles.muted}>
              Loading JARVIS analytics...
            </Text>
          </View>
        ) : error && !data ? (
          <View style={styles.emptyCard}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.primaryButton} onPress={loadData}>
              <Text style={styles.primaryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : data ? (
          <>
            <View style={styles.privacyCard}>
              <Text style={styles.privacyTitle}>
                Privacy-safe monitoring
              </Text>
              <Text style={styles.privacyText}>
                {data.privacy.note}
              </Text>
            </View>

            <Text style={styles.sectionHeading}>
              Performance overview
            </Text>

            <View style={styles.statsGrid}>
              <StatCard
                label="Interactions"
                value={formatNumber(data.summary.totalInteractions)}
                hint={`Last ${days} days`}
              />
              <StatCard
                label="Success rate"
                value={`${data.summary.successRate}%`}
                hint={`${formatNumber(data.summary.failedRequests)} failed`}
              />
              <StatCard
                label="Average response"
                value={`${formatNumber(data.summary.avgResponseMs)} ms`}
                hint="Average processing time"
              />
              <StatCard
                label="Historical conversations"
                value={formatNumber(data.historical?.conversations ?? 0)}
                hint={`${formatNumber(data.historical?.assistantMessages ?? 0)} assistant messages`}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Response performance</Text>
              <Text style={styles.performanceValue}>
                {formatNumber(data.summary.avgResponseMs)} ms
              </Text>
              <View style={styles.performanceRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.smallLabel}>Fastest</Text>
                  <Text style={styles.performanceSmall}>
                    {formatNumber(data.summary.minResponseMs)} ms
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.smallLabel}>Slowest</Text>
                  <Text style={styles.performanceSmall}>
                    {formatNumber(data.summary.maxResponseMs)} ms
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.smallLabel}>Failed</Text>
                  <Text style={[styles.performanceSmall, { color: '#B91C1C' }]}>
                    {formatNumber(data.summary.failedRequests)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Daily interactions</Text>
              <Text style={styles.cardSubtitle}>
                Recorded assistant events across the selected period.
              </Text>

              {data.daily.length === 0 ? (
                <Text style={styles.muted}>No daily data available.</Text>
              ) : (
                <View style={styles.chart}>
                  {data.daily.map((item) => {
                    const maximum = Math.max(
                      ...data.daily.map((entry) => entry.interactions),
                      1,
                    );

                    const height = Math.max(
                      3,
                      (item.interactions / maximum) * 110,
                    );

                    return (
                      <View key={item.date} style={styles.chartColumn}>
                        <Text style={styles.chartValue}>
                          {item.interactions > 0
                            ? item.interactions
                            : ''}
                        </Text>
                        <View style={styles.chartBarArea}>
                          <View
                            style={[
                              styles.chartBar,
                              { height },
                            ]}
                          />
                        </View>
                        <Text style={styles.chartDate}>
                          {item.date.slice(5)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            <DistributionCard
              title="Languages"
              subtitle="Language distribution"
              items={data.languages}
            />

            <DistributionCard
              title="User types"
              subtitle="Worker and employer usage"
              items={data.userTypes}
            />

            <DistributionCard
              title="Input modes"
              subtitle="Text and voice usage"
              items={data.inputModes}
            />

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Top intents</Text>
              <Text style={styles.cardSubtitle}>
                Interaction volume and success rate.
              </Text>

              {data.intents.length === 0 ? (
                <Text style={styles.muted}>No intents recorded.</Text>
              ) : (
                data.intents.map((intent) => (
                  <View key={intent.name} style={styles.intentRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.intentName}>
                        {titleCase(intent.name)}
                      </Text>
                      <Text style={styles.intentCount}>
                        {formatNumber(intent.value)} interactions
                      </Text>
                    </View>

                    <View style={styles.intentRate}>
                      <Text
                        style={[
                          styles.rateText,
                          {
                            color:
                              intent.successRate >= 95
                                ? '#15803D'
                                : intent.successRate >= 80
                                  ? '#B45309'
                                  : '#B91C1C',
                          },
                        ]}
                      >
                        {intent.successRate}%
                      </Text>
                      <Text style={styles.smallLabel}>Success</Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Recent failures</Text>
              <Text style={styles.cardSubtitle}>
                Operational metadata only. No user messages or transcripts.
              </Text>

              {data.recentFailures.length === 0 ? (
                <View style={styles.noFailures}>
                  <Text style={styles.noFailuresTitle}>
                    No recent failures
                  </Text>
                  <Text style={styles.muted}>
                    No failed interactions were recorded in this period.
                  </Text>
                </View>
              ) : (
                data.recentFailures.map((failure, index) => (
                  <View
                    key={`${failure.occurredAt}-${failure.intent}-${index}`}
                    style={styles.failureRow}
                  >
                    <View style={styles.failureHeader}>
                      <Text style={styles.failureIntent}>
                        {titleCase(failure.intent)}
                      </Text>
                      <Text style={styles.failureError}>
                        {failure.errorCode || 'unknown'}
                      </Text>
                    </View>

                    <Text style={styles.failureMeta}>
                      {titleCase(failure.userType)} · {failure.language} ·{' '}
                      {titleCase(failure.inputMode)}
                    </Text>

                    <View style={styles.failureFooter}>
                      <Text style={styles.smallLabel}>
                        {formatDate(failure.occurredAt)}
                      </Text>
                      <Text style={styles.smallLabel}>
                        {formatNumber(failure.responseTimeMs)} ms
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.coverageCard}>
              <Text style={styles.coverageTitle}>Telemetry coverage</Text>
              <Text style={styles.coverageValue}>
                {formatNumber(
                  data.telemetryCoverage?.eventsRecorded ??
                    data.summary.totalInteractions,
                )}
              </Text>
              <Text style={styles.coverageText}>
                {data.telemetryCoverage?.note ||
                  'Telemetry information is provided by the backend.'}
              </Text>
            </View>

            <Text style={styles.footer}>
              Data is supplied by the existing HireMate JARVIS backend.
              This screen does not create another assistant.
            </Text>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function titleCase(value: string) {
  return value
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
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

function DistributionCard({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: { name: string; value: number }[];
}) {
  const maximum = Math.max(...items.map((item) => item.value), 1);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardSubtitle}>{subtitle}</Text>

      {items.length === 0 ? (
        <Text style={styles.muted}>No data available.</Text>
      ) : (
        items.map((item) => (
          <View key={item.name} style={styles.distributionItem}>
            <View style={styles.distributionHeader}>
              <Text style={styles.distributionName}>
                {titleCase(item.name)}
              </Text>
              <Text style={styles.distributionValue}>
                {item.value.toLocaleString()}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 22,
  },
  orb: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '900',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveText: {
    color: '#15803D',
    fontSize: 8,
    fontWeight: '900',
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 12,
    marginBottom: 15,
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 17,
  },
  rangeButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  rangeButtonActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  rangeText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  rangeTextActive: {
    color: '#FFFFFF',
  },
  refreshButton: {
    marginLeft: 'auto',
    padding: 8,
  },
  refreshText: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  privacyCard: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 11,
    padding: 13,
    marginBottom: 19,
  },
  privacyTitle: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 5,
  },
  privacyText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    lineHeight: 16,
  },
  sectionHeading: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 11,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 12,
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
    fontSize: 21,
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
    marginBottom: 12,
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
    marginBottom: 13,
  },
  performanceValue: {
    color: Colors.light.primary,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 13,
    marginBottom: 17,
  },
  performanceRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: 13,
  },
  smallLabel: {
    color: Colors.light.textMuted,
    fontSize: 9,
  },
  performanceSmall: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 160,
    gap: 3,
    paddingTop: 10,
  },
  chartColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  chartValue: {
    color: Colors.light.textMuted,
    fontSize: 7,
    height: 13,
  },
  chartBarArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  chartBar: {
    width: '65%',
    maxWidth: 15,
    backgroundColor: Colors.light.primary,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    minHeight: 3,
  },
  chartDate: {
    color: Colors.light.textMuted,
    fontSize: 7,
    marginTop: 5,
  },
  distributionItem: {
    marginBottom: 14,
  },
  distributionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  distributionName: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '700',
  },
  distributionValue: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  progressTrack: {
    height: 7,
    borderRadius: 5,
    backgroundColor: Colors.light.backgroundSelected,
    overflow: 'hidden',
  },
  progressFill: {
    height: 7,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
  },
  intentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  intentName: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
  },
  intentCount: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 4,
  },
  intentRate: {
    alignItems: 'flex-end',
  },
  rateText: {
    fontSize: 13,
    fontWeight: '900',
  },
  failureRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  failureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  failureIntent: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
    flex: 1,
  },
  failureError: {
    color: '#B91C1C',
    fontSize: 9,
    fontWeight: '800',
  },
  failureMeta: {
    color: Colors.light.textSecondary,
    fontSize: 9,
    marginTop: 5,
  },
  failureFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  noFailures: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  noFailuresTitle: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },
  coverageCard: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 15,
  },
  coverageTitle: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '800',
  },
  coverageValue: {
    color: Colors.light.primary,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 7,
  },
  coverageText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 6,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 9,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 17,
  },
  loading: {
    alignItems: 'center',
    padding: 35,
    gap: 10,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 20,
    alignItems: 'center',
  },
  error: {
    color: '#B91C1C',
    fontSize: 11,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
