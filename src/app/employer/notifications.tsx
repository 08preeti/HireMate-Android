import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/notificationService';
import type { NotificationItem } from '../../types';

export default function EmployerNotificationsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async (isRefresh = false) => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const res = await notificationService.list(token, filter, 1, 30);
      setItems(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, filter]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    if (!token) return;
    try {
      await notificationService.markRead(token, id);
      await loadNotifications(true);
    } catch {
      // Ignore
    }
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    try {
      await notificationService.markAllRead(token);
      await loadNotifications(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not mark all read.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    try {
      await notificationService.deleteNotification(token, id);
      await loadNotifications(true);
    } catch {
      // Ignore
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadNotifications(true)} />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Notifications ({unreadCount})</Text>
          {unreadCount > 0 ? (
            <Pressable onPress={() => void handleMarkAllRead()}>
              <Text style={styles.markAll}>Read all</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.tabs}>
          <Pressable
            style={[styles.tabBtn, filter === 'all' && styles.tabBtnActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.tabText, filter === 'all' && styles.tabTextActive]}>All</Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, filter === 'unread' && styles.tabBtnActive]}
            onPress={() => setFilter('unread')}
          >
            <Text style={[styles.tabText, filter === 'unread' && styles.tabTextActive]}>Unread</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => void loadNotifications()}>
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.helper}>No notifications to show.</Text>
          </View>
        ) : (
          items.map((item) => (
            <View
              key={item._id}
              style={[styles.card, !item.isRead && styles.unreadCard]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                {!item.isRead ? <View style={styles.dot} /> : null}
              </View>
              <Text style={styles.itemMsg}>{item.message}</Text>
              <Text style={styles.itemDate}>
                {new Date(item.createdAt).toLocaleString()}
              </Text>
              <View style={styles.rowGap}>
                {!item.isRead ? (
                  <Pressable onPress={() => void handleMarkRead(item._id)}>
                    <Text style={styles.actionText}>Mark read</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => void handleDelete(item._id)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          ))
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
  title: { fontSize: 19, fontWeight: '800', color: Colors.light.text, flex: 1 },
  markAll: { fontSize: 13, fontWeight: '700', color: Colors.light.primary },
  tabs: { flexDirection: 'row', gap: 10 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: Colors.light.text },
  tabTextActive: { color: Colors.light.white },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 6,
  },
  unreadCard: { borderColor: Colors.light.primary, backgroundColor: Colors.light.primaryLight },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: Colors.light.text, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.light.primary },
  itemMsg: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  itemDate: { fontSize: 11, color: Colors.light.textMuted },
  rowGap: { flexDirection: 'row', gap: 16, marginTop: 4 },
  actionText: { fontSize: 12, fontWeight: '700', color: Colors.light.primary },
  deleteText: { fontSize: 12, fontWeight: '700', color: Colors.light.danger },
  helper: { fontSize: 14, color: Colors.light.textSecondary },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700' },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
