
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Colors, Radius, Spacing } from '../../constants/theme';

type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  message: string;
  job?: string;
  application?: string;
  isRead: boolean;
  createdAt: string;
};

type NotificationsResponse = {
  notifications: NotificationItem[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  hasMore: boolean;
};

type FilterType = 'all' | 'unread' | 'read';

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
  { label: 'Read', value: 'read' },
];

function timeAgo(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

  return date.toLocaleDateString();
}

function notificationIcon(type: string): string {
  if (type.includes('accepted') || type.includes('approved')) return '✓';
  if (type.includes('declined') || type.includes('rejected')) return '!';
  if (type.includes('offer')) return '★';
  if (type.includes('verification')) return '◆';
  if (type.includes('job')) return '⌕';
  if (type.includes('completed')) return '✓';
  if (type.includes('announcement')) return 'i';
  return '●';
}

export default function WorkerNotificationsScreen() {
  const { session } = useAuth();
  const token = session?.token;

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async (isRefresh = false) => {
    if (!token) {
      setLoading(false);
      setError('Please sign in again to view notifications.');
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await api.get<NotificationsResponse>(
        `/notifications?filter=${filter}&page=1&limit=30`,
        token,
      );

      const notifications = Array.isArray(response.notifications)
        ? response.notifications
        : [];

      setItems(notifications);
      setUnreadCount(
        typeof response.unreadCount === 'number'
          ? response.unreadCount
          : notifications.filter((item) => !item.isRead).length,
      );
    } catch {
      setError('Could not load notifications. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, token]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (item: NotificationItem) => {
    if (item.isRead || !token) return;

    setItems((current) =>
      current.map((notification) =>
        notification._id === item._id
          ? { ...notification, isRead: true }
          : notification,
      ),
    );

    setUnreadCount((current) => Math.max(0, current - 1));

    try {
      await api.patch(`/notifications/${item._id}/read`, {}, token);
    } catch {
      loadNotifications(true);
    }
  };

  const markAllRead = async () => {
    if (!token || unreadCount === 0) return;

    const previousItems = items;
    const previousCount = unreadCount;

    setItems((current) =>
      current.map((item) => ({ ...item, isRead: true })),
    );
    setUnreadCount(0);

    try {
      await api.patch('/notifications/read-all', {}, token);
    } catch {
      setItems(previousItems);
      setUnreadCount(previousCount);
      setError('Could not mark all notifications as read.');
    }
  };

  const openNotification = async (item: NotificationItem) => {
    await markRead(item);

    if (item.job) {
      router.push(`/worker/jobs/${item.job}`);
      return;
    }

    if (item.application) {
      router.push('/worker/my-jobs');
    }
  };

  const renderItem = ({ item }: { item: NotificationItem }) => (
    <Pressable
      onPress={() => openNotification(item)}
      style={[
        styles.notification,
        !item.isRead && styles.unreadNotification,
      ]}
    >
      <View style={styles.icon}>
        <Text style={styles.iconText}>{notificationIcon(item.type)}</Text>
      </View>

      <View style={styles.notificationContent}>
        <View style={styles.titleRow}>
          <Text style={styles.notificationTitle} numberOfLines={2}>
            {item.title}
          </Text>

          {!item.isRead && <View style={styles.unreadDot} />}
        </View>

        <Text style={styles.message}>{item.message}</Text>

        <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>Notifications</Text>
            <Text style={styles.subtitle}>
              Stay updated with your activity
            </Text>
          </View>

          {unreadCount > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setFilter(item.value)}
              style={[
                styles.filterButton,
                filter === item.value && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item.value && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {unreadCount > 0 && (
          <Pressable onPress={markAllRead} style={styles.markAllButton}>
            <Text style={styles.markAllText}>Mark all as read</Text>
          </Pressable>
        )}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
            <Text style={styles.loadingText}>Loading notifications...</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              onPress={() => loadNotifications()}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={
              items.length === 0 ? styles.emptyList : styles.list
            }
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadNotifications(true)}
                tintColor={Colors.light.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={styles.emptyIcon}>♧</Text>
                <Text style={styles.emptyTitle}>No notifications</Text>
                <Text style={styles.emptyText}>
                  New updates will appear here.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  countBadge: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countText: {
    color: Colors.light.white,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.three,
  },
  filterButton: {
    paddingHorizontal: 18,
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
    fontSize: 13,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  activeFilterText: {
    color: Colors.light.white,
  },
  markAllButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
  },
  markAllText: {
    color: Colors.light.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    paddingBottom: 24,
    gap: 10,
  },
  notification: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 15,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  unreadNotification: {
    backgroundColor: Colors.light.primaryLight,
    borderColor: Colors.light.primary,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    color: Colors.light.primary,
    fontWeight: '800',
    fontSize: 17,
  },
  notificationContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.text,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.primary,
  },
  message: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    lineHeight: 19,
    marginTop: 5,
  },
  time: {
    fontSize: 11,
    color: Colors.light.textMuted,
    marginTop: 8,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: Colors.light.textSecondary,
  },
  errorText: {
    color: Colors.light.danger,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 14,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  retryText: {
    color: Colors.light.white,
    fontWeight: '700',
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyIcon: {
    fontSize: 38,
    color: Colors.light.textMuted,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: 12,
  },
  emptyText: {
    color: Colors.light.textSecondary,
    marginTop: 5,
  },
});
