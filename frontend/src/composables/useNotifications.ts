import { ref } from 'vue';
import { api } from '../api/client';
import type { Notification, NotificationListResponse } from '../types';

export function useNotifications() {
  const notifications = ref<Notification[]>([]);
  const unreadCount = ref(0);
  const loading = ref(false);
  const error = ref<string | null>(null);

  let intervalId: ReturnType<typeof setInterval> | null = null;
  let visibilityHandler: (() => void) | null = null;

  async function fetchNotifications(): Promise<void> {
    loading.value = true;
    error.value = null;

    try {
      const response = await api.get<NotificationListResponse>(
        '/notifications?limit=20&offset=0',
      );

      notifications.value = response.items;
      unreadCount.value = response.unreadCount;
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch notifications';
    } finally {
      loading.value = false;
    }
  }

  async function fetchUnreadCount(): Promise<void> {
    try {
      const response = await api.get<{ count: number }>(
        '/notifications/unread-count',
      );

      unreadCount.value = response.count;
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch unread count';
    }
  }

  async function markAsRead(notificationId: string): Promise<void> {
    error.value = null;

    try {
      await api.patch(`/notifications/${notificationId}/read`);

      const item = notifications.value.find((n) => n.id === notificationId);

      if (item && !item.isRead) {
        item.isRead = true;

        if (unreadCount.value > 0) {
          unreadCount.value -= 1;
        }
      }
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to mark notification as read';
      throw e;
    }
  }

  async function markAllAsRead(): Promise<void> {
    error.value = null;

    try {
      await api.patch('/notifications/read-all');

      notifications.value.forEach((item) => {
        item.isRead = true;
      });

      unreadCount.value = 0;
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to mark all as read';
      throw e;
    }
  }

  async function removeNotification(notificationId: string): Promise<void> {
    error.value = null;

    try {
      const item = notifications.value.find((n) => n.id === notificationId);

      await api.delete(`/notifications/${notificationId}`);

      notifications.value = notifications.value.filter(
        (n) => n.id !== notificationId,
      );

      if (item && !item.isRead && unreadCount.value > 0) {
        unreadCount.value -= 1;
      }
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to delete notification';
      throw e;
    }
  }

  function startPolling(): void {
    if (intervalId) return;

    void fetchUnreadCount();

    intervalId = setInterval(() => {
      if (!document.hidden) {
        void fetchUnreadCount();
      }
    }, 30_000);

    visibilityHandler = () => {
      if (!document.hidden) {
        void fetchUnreadCount();
      }
    };

    document.addEventListener('visibilitychange', visibilityHandler);
  }

  function stopPolling(): void {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }

    if (visibilityHandler) {
      document.removeEventListener('visibilitychange', visibilityHandler);
      visibilityHandler = null;
    }
  }

  return {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    startPolling,
    stopPolling,
  };
}
