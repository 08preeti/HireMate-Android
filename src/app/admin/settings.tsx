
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

type SettingsData = Awaited<
  ReturnType<typeof adminAuth.getSettings>
>['data'];

export default function AdminSettingsScreen() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAuth.getSettings();
      setSettings(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load platform settings.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  if (loading && !settings) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading platform settings...</Text>
      </View>
    );
  }

  if (error && !settings) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.button} onPress={loadSettings}>
          <Text style={styles.buttonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (!settings) return null;

  const platform = settings.platform;
  const moderation = settings.moderation;
  const security = settings.security;
  const jarvis = settings.jarvis;
  const notifications = settings.notifications;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Admin navigation</Text>
        </Pressable>

        <View style={styles.headingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Platform settings</Text>
            <Text style={styles.subtitle}>
              Configuration and operational policies for HireMate.
            </Text>
          </View>

          <Pressable
            style={styles.refreshButton}
            onPress={loadSettings}
            disabled={loading}
          >
            <Text style={styles.refreshText}>↻ Refresh</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Read-only mode</Text>
          <Text style={styles.noticeText}>
            These values are loaded from the platform settings API.
            Changes are not made from this screen.
          </Text>
        </View>

        <Section title="Platform identity">
          <SettingRow label="Platform name" value={platform.name} />
          <SettingRow label="Support email" value={platform.supportEmail} />
          <SettingRow label="Timezone" value={platform.timezone} />
          <SettingRow
            label="Maintenance mode"
            value={platform.maintenanceMode ? 'Enabled' : 'Disabled'}
            status={platform.maintenanceMode}
          />
          <SettingRow
            label="Maintenance message"
            value={platform.maintenanceMessage || 'Not configured'}
          />
        </Section>

        <Section title="Job categories">
          <SettingRow
            label="Total categories"
            value={String(settings.jobCategories.length)}
          />

          {settings.jobCategories.map((category) => (
            <View key={category.slug} style={styles.category}>
              <View style={{ flex: 1 }}>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryMeta}>
                  {category.slug}
                  {category.type ? ` · ${category.type}` : ''}
                </Text>
              </View>
              <StatusPill active={category.active} />
            </View>
          ))}
        </Section>

        <Section title="Languages">
          {settings.languages.map((language) => (
            <SettingRow
              key={language}
              label={language}
              value="Available"
              status
            />
          ))}
        </Section>

        <Section title="Notifications">
          <SettingRow
            label="Email notifications"
            value={enabled(notifications.emailEnabled)}
            status={notifications.emailEnabled}
          />
          <SettingRow
            label="SMS notifications"
            value={enabled(notifications.smsEnabled)}
            status={notifications.smsEnabled}
          />
          <SettingRow
            label="Announcement digest"
            value={enabled(notifications.announcementDigest)}
            status={notifications.announcementDigest}
          />
          <SettingRow
            label="Moderation alerts"
            value={enabled(notifications.moderationAlerts)}
            status={notifications.moderationAlerts}
          />
        </Section>

        <Section title="Moderation policies">
          <SettingRow
            label="Automatic job approval"
            value={enabled(moderation.autoApproveJobs)}
            status={moderation.autoApproveJobs}
          />
          <SettingRow
            label="Suspension reason required"
            value={enabled(moderation.requireReasonForSuspension)}
            status={moderation.requireReasonForSuspension}
          />
          <SettingRow
            label="New employer approval"
            value={enabled(moderation.requireApprovalForNewEmployers)}
            status={moderation.requireApprovalForNewEmployers}
          />
          <SettingRow
            label="Default report priority"
            value={moderation.defaultReportPriority}
          />
          <SettingRow
            label="Appeal window"
            value={`${moderation.appealWindowDays ?? 'Default'} days`}
          />
          <SettingRow
            label="Minimum serial reports"
            value={String(moderation.serialReporterMinReports ?? 'Default')}
          />
          <SettingRow
            label="Dismissed report threshold"
            value={`${moderation.serialReporterDismissedPct ?? 'Default'}%`}
          />

          {moderation.reportDeadlineHours ? (
            <>
              <SettingRow
                label="Critical deadline"
                value={`${moderation.reportDeadlineHours.critical} hours`}
              />
              <SettingRow
                label="High deadline"
                value={`${moderation.reportDeadlineHours.high} hours`}
              />
              <SettingRow
                label="Medium deadline"
                value={`${moderation.reportDeadlineHours.medium} hours`}
              />
              <SettingRow
                label="Low deadline"
                value={`${moderation.reportDeadlineHours.low} hours`}
              />
            </>
          ) : null}
        </Section>

        <Section title="JARVIS configuration">
          <SettingRow
            label="Assistant enabled"
            value={enabled(jarvis.enabled)}
            status={jarvis.enabled}
          />
          <SettingRow
            label="Voice enabled"
            value={enabled(jarvis.voiceEnabled)}
            status={jarvis.voiceEnabled}
          />
          <SettingRow
            label="Conversation content review"
            value="Unavailable by privacy policy"
            status={false}
          />
          <SettingRow
            label="Telemetry retention"
            value={`${jarvis.analyticsRetentionDays} days`}
          />
          <Text style={styles.subheading}>Supported languages</Text>
          <Text style={styles.bodyText}>
            {jarvis.languages.join(', ') || 'None configured'}
          </Text>
        </Section>

        <Section title="Admin security policies">
          <SettingRow
            label="Admin session duration"
            value={`${security.sessionHours} hours`}
          />
          <SettingRow
            label="MFA enforcement"
            value={enabled(security.enforceMfaForAdmins)}
            status={security.enforceMfaForAdmins}
          />
          <SettingRow
            label="Minimum password length"
            value={`${security.passwordMinLength} characters`}
          />
          <SettingRow
            label="Login attempts before lockout"
            value={`${security.maxLoginAttemptsPer15Minutes} per 15 minutes`}
          />
        </Section>

        <Text style={styles.footer}>
          Last updated: {settings.updatedAt
            ? new Date(settings.updatedAt).toLocaleString()
            : 'Not available'}
        </Text>
      </ScrollView>
    </View>
  );
}

function enabled(value: boolean) {
  return value ? 'Enabled' : 'Disabled';
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function SettingRow({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status?: boolean;
}) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Text
        style={[
          styles.settingValue,
          status === true && styles.enabled,
          status === false && styles.disabled,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <View
      style={[
        styles.pill,
        active ? styles.pillEnabled : styles.pillDisabled,
      ]}
    >
      <Text
        style={[
          styles.pillText,
          active ? styles.enabled : styles.disabled,
        ]}
      >
        {active ? 'Active' : 'Inactive'}
      </Text>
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: 24,
    gap: 12,
  },
  back: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
    marginBottom: 16,
  },
  heading: {
    color: Colors.light.text,
    fontSize: 23,
    fontWeight: '900',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  refreshButton: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  refreshText: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  notice: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 10,
    padding: 13,
    marginBottom: 16,
  },
  noticeTitle: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '900',
  },
  noticeText: {
    color: '#1E40AF',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  section: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 10,
  },
  settingRow: {
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    gap: 5,
  },
  settingLabel: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  settingValue: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: '800',
  },
  enabled: {
    color: '#15803D',
  },
  disabled: {
    color: '#B91C1C',
  },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingVertical: 11,
    gap: 8,
  },
  categoryName: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '800',
  },
  categoryMeta: {
    color: Colors.light.textMuted,
    fontSize: 9,
    marginTop: 4,
  },
  pill: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  pillEnabled: {
    backgroundColor: '#DCFCE7',
  },
  pillDisabled: {
    backgroundColor: '#FEE2E2',
  },
  pillText: {
    fontSize: 9,
    fontWeight: '900',
  },
  subheading: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 12,
  },
  bodyText: {
    color: Colors.light.text,
    fontSize: 11,
    marginTop: 5,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 8,
  },
  muted: {
    color: Colors.light.textMuted,
    fontSize: 11,
  },
  error: {
    color: '#B91C1C',
    fontSize: 12,
    textAlign: 'center',
  },
  button: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 9,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
