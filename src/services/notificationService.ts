import api from './api';
import type { NotificationsResponse } from '../types';

export type NotificationFilter = 'all' | 'unread';

export const notificationService = {
  list(
    token: string,
    filter: NotificationFilter = 'all',
    page = 1,
    limit = 20,
  ): Promise<NotificationsResponse> {
    return api.get<NotificationsResponse>(
      `/notifications?filter=${filter}&page=${page}&limit=${limit}`,
      token,
    );
  },

  unreadCount(token: string): Promise<{ unreadCount: number }> {
    return api.get<{ unreadCount: number }>('/notifications/unread-count', token);
  },

  markRead(token: string, id: string): Promise<unknown> {
    return api.patch(`/notifications/${encodeURIComponent(id)}/read`, {}, token);
  },

  markAllRead(token: string): Promise<unknown> {
    return api.patch('/notifications/read-all', {}, token);
  },

  deleteNotification(token: string, id: string): Promise<unknown> {
    return api.delete(`/notifications/${encodeURIComponent(id)}`, token);
  },

  getPreferences(token: string): Promise<{ jobMatches: boolean }> {
    return api.get<{ jobMatches: boolean }>('/notifications/preferences', token);
  },

  setPreferences(token: string, jobMatches: boolean): Promise<{ jobMatches: boolean }> {
    return api.patch<{ jobMatches: boolean }>(
      '/notifications/preferences',
      { jobMatches },
      token,
    );
  },
};
