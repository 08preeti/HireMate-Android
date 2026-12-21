import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { locationService } from '../../services/locationService';
import type { Application, RouteInfo } from '../../types';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

const ACTIVE_STATUSES = new Set(['confirmed', 'on_the_way', 'arrived', 'in_progress']);

export default function WorkerNavigateScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const { token, worker } = useAuth();

  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedId, setSelectedId] = useState<string>(params.applicationId || '');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [permissionStatus, setPermissionStatus] = useState<string>('unknown');
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [lastSharedAt, setLastSharedAt] = useState<string | null>(null);

  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const loadApplications = useCallback(async (isRefresh = false) => {
    if (!token || !worker?.phone) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const list = await api.get<Application[]>(
        `/workers/my-jobs/${encodeURIComponent(worker.phone)}`,
        token,
      );
      const active = (Array.isArray(list) ? list : []).filter((a) =>
        ACTIVE_STATUSES.has(a.status),
      );
      setApplications(active);
      if (active.length > 0 && (!selectedId || !active.some((a) => a._id === selectedId))) {
        setSelectedId(active[0]._id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load active work.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, worker?.phone, selectedId]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const stopSharing = useCallback(() => {
    if (watchRef.current) {
      watchRef.current.remove();
      watchRef.current = null;
    }
    setSharing(false);
  }, []);

  useEffect(() => {
    return () => {
      stopSharing();
    };
  }, [stopSharing]);

  const selectedApp = applications.find((a) => a._id === selectedId) ?? null;

  const requestAndFetchLocation = useCallback(async (): Promise<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setPermissionStatus(status);
    if (status !== 'granted') {
      Alert.alert(
        'Location Permission Required',
        'Enable location permission in settings to view routes and share your arrival status.',
      );
      return null;
    }
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      Alert.alert('GPS Disabled', 'Please turn on your device location services (GPS).');
      return null;
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const fix = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy ?? 25,
    };
    setCoords(fix);
    return fix;
  }, []);

  const loadRoute = useCallback(async () => {
    if (!token || !selectedApp) return;
    setRouteLoading(true);
    try {
      const fix = coords || (await requestAndFetchLocation());
      if (!fix) return;
      const route = await locationService.getRouteToJob(token, selectedApp._id, {
        lat: fix.lat,
        lng: fix.lng,
      });
      setRouteInfo(route);
    } catch (err) {
      Alert.alert(
        'Route Unavailable',
        err instanceof Error ? err.message : 'Could not fetch route to job.',
      );
    } finally {
      setRouteLoading(false);
    }
  }, [token, selectedApp, coords, requestAndFetchLocation]);

  const toggleLocationSharing = async (enable: boolean) => {
    if (!token || !selectedApp) return;

    if (!enable) {
      stopSharing();
      try {
        await applicationService.setLocationConsent(token, selectedApp._id, false);
        await loadApplications(true);
      } catch {
        // Non-blocking
      }
      return;
    }

    const fix = await requestAndFetchLocation();
    if (!fix) return;

    try {
      await applicationService.setLocationConsent(token, selectedApp._id, true);
      await locationService.sendLiveLocation(token, selectedApp._id, {
        ...fix,
        recordedAt: Date.now(),
      });
      setLastSharedAt(new Date().toLocaleTimeString());
      setSharing(true);

      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 15000,
          distanceInterval: 30,
        },
        async (loc) => {
          const nextFix = {
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
            accuracy: loc.coords.accuracy ?? 25,
          };
          setCoords(nextFix);
          try {
            await locationService.sendLiveLocation(token, selectedApp._id, {
              ...nextFix,
              recordedAt: Date.now(),
            });
            setLastSharedAt(new Date().toLocaleTimeString());
          } catch {
            // Will retry on next GPS tick
          }
        },
      );
    } catch (err) {
      stopSharing();
      Alert.alert(
        'Location Sharing Failed',
        err instanceof Error ? err.message : 'Could not start live location sharing.',
      );
    }
  };

  const openExternalMaps = () => {
    if (!selectedApp?.job) return;
    const job = selectedApp.job;
    if (job.latitude && job.longitude) {
      void Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${job.latitude},${job.longitude}`,
      );
    } else {
      const q = encodeURIComponent(localized(job.location));
      void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadApplications(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Job Navigation</Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadApplications()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : applications.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>No Active Work</Text>
            <Text style={styles.helper}>
              Navigation and live location sharing are available once you have a confirmed or active job.
            </Text>
          </View>
        ) : (
          <>
            {applications.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selectorRow}>
                {applications.map((app) => (
                  <Pressable
                    key={app._id}
                    style={[styles.chip, app._id === selectedId && styles.chipActive]}
                    onPress={() => {
                      stopSharing();
                      setRouteInfo(null);
                      setSelectedId(app._id);
                    }}
                  >
                    <Text style={[styles.chipText, app._id === selectedId && styles.chipTextActive]}>
                      {localized(app.job?.jobTitle) || 'Active Job'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}

            {selectedApp ? (
              <>
                <View style={styles.card}>
                  <Text style={styles.jobTitle}>{localized(selectedApp.job?.jobTitle) || 'Job'}</Text>
                  <Text style={styles.company}>{selectedApp.job?.companyName || 'Employer'}</Text>
                  <Text style={styles.meta}>
                    Location: {localized(selectedApp.job?.location) || 'Not specified'}
                  </Text>
                  <Text style={styles.meta}>
                    Status: {selectedApp.status.replace(/_/g, ' ').toUpperCase()}
                  </Text>
                </View>

                <View style={styles.card}>
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sectionTitle}>Live Location Sharing</Text>
                      <Text style={styles.helper}>
                        Share your live GPS with the employer while heading to the job site. You can stop anytime.
                      </Text>
                    </View>
                    <Switch
                      value={sharing}
                      onValueChange={(v) => void toggleLocationSharing(v)}
                      trackColor={{ true: Colors.light.primary, false: Colors.light.border }}
                    />
                  </View>
                  {lastSharedAt ? (
                    <Text style={styles.meta}>Last update sent at {lastSharedAt}</Text>
                  ) : null}
                  {coords ? (
                    <Text style={styles.meta}>
                      Current GPS: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)} (±{Math.round(coords.accuracy)}m)
                    </Text>
                  ) : null}
                  {permissionStatus === 'denied' ? (
                    <Text style={styles.errorText}>Location permission was denied.</Text>
                  ) : null}
                </View>

                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Route & Directions</Text>
                  <View style={styles.btnRow}>
                    <Pressable
                      style={[styles.primaryBtn, { flex: 1 }]}
                      onPress={() => void loadRoute()}
                      disabled={routeLoading}
                    >
                      <Text style={styles.primaryBtnText}>
                        {routeLoading ? 'Calculating...' : 'Get Route'}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.secondaryBtn, { flex: 1 }]}
                      onPress={openExternalMaps}
                    >
                      <Text style={styles.secondaryBtnText}>Open Google Maps</Text>
                    </Pressable>
                  </View>

                  {routeInfo ? (
                    <View style={styles.routeBox}>
                      <Text style={styles.routeSummary}>
                        Distance:{' '}
                        {routeInfo.distanceKm != null
                          ? `${routeInfo.distanceKm.toFixed(1)} km`
                          : routeInfo.distanceMeters != null
                            ? `${(routeInfo.distanceMeters / 1000).toFixed(1)} km`
                            : 'N/A'}
                        {'  •  '}
                        ETA:{' '}
                        {routeInfo.durationMinutes != null
                          ? `${Math.round(routeInfo.durationMinutes)} min`
                          : routeInfo.durationSeconds != null
                            ? `${Math.round(routeInfo.durationSeconds / 60)} min`
                            : 'N/A'}
                      </Text>
                      {routeInfo.steps?.slice(0, 8).map((step, idx) => (
                        <Text key={idx} style={styles.stepText}>
                          {idx + 1}. {step.instruction}
                        </Text>
                      ))}
                    </View>
                  ) : null}
                </View>
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  center: { padding: Spacing.seven, alignItems: 'center' },
  selectorRow: { gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  chipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.light.text },
  chipTextActive: { color: Colors.light.white },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 8,
  },
  jobTitle: { fontSize: 18, fontWeight: '800', color: Colors.light.text },
  company: { fontSize: 14, fontWeight: '600', color: Colors.light.primary },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  helper: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 18 },
  meta: { fontSize: 13, color: Colors.light.textSecondary },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 14 },
  routeBox: {
    marginTop: 8,
    padding: Spacing.three,
    backgroundColor: Colors.light.surfaceSecondary,
    borderRadius: Radius.md,
    gap: 6,
  },
  routeSummary: { fontSize: 14, fontWeight: '700', color: Colors.light.text },
  stepText: { fontSize: 13, color: Colors.light.textSecondary },
  errorText: { fontSize: 13, color: Colors.light.danger },
});
