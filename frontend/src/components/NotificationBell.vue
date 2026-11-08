<template>
  <div ref="bellRef" class="notification-bell">
    <button
      class="bell-button"
      type="button"
      aria-label="Notifications"
      @click="togglePanel"
    >
      🔔
      <span v-if="unreadCount > 0" class="badge">
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
    </button>

    <div v-if="isOpen" class="dropdown">
      <div class="dropdown-header">
        <strong>Notifications</strong>

        <div class="dropdown-actions">
          <button
            v-if="unreadCount > 0"
            type="button"
            class="link-button"
            @click="markAll"
          >
            Mark all read
          </button>

          <button type="button" class="link-button" @click="refresh">
            Refresh
          </button>
        </div>
      </div>

      <div v-if="loading && notifications.length === 0" class="state">
        Loading...
      </div>

      <div v-else-if="error" class="state error">
        {{ error }}
      </div>

      <div v-else-if="notifications.length === 0" class="state">
        No notifications
      </div>

      <div v-else class="list">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="item"
          :class="{ unread: !notification.isRead }"
          @click="openNotification(notification)"
        >
          <div class="item-content">
            <div class="item-title">
              {{ notification.title }}
            </div>

            <div v-if="notification.body" class="item-body">
              {{ notification.body }}
            </div>

            <div class="item-meta">
              {{ formatDateTime(notification.createdAt) }}
            </div>
          </div>

          <button
            type="button"
            class="delete-button"
            aria-label="Delete notification"
            @click.stop="remove(notification.id)"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useNotifications } from '../composables/useNotifications';
import { formatDateTime } from '../utils/time';
import type { Notification } from '../types';

const bellRef = ref<HTMLElement | null>(null);
const isOpen = ref(false);

const {
  notifications,
  unreadCount,
  loading,
  error,
  fetchNotifications,
  markAsRead,
  markAllAsRead,
  removeNotification,
  startPolling,
  stopPolling,
} = useNotifications();

function togglePanel(): void {
  isOpen.value = !isOpen.value;

  if (isOpen.value) {
    void fetchNotifications();
  }
}

function handleClickOutside(event: MouseEvent): void {
  if (!bellRef.value) return;

  if (!bellRef.value.contains(event.target as Node)) {
    isOpen.value = false;
  }
}

async function openNotification(notification: Notification): Promise<void> {
  if (!notification.isRead) {
    try {
      await markAsRead(notification.id);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Failed to mark notification');
    }
  }
}

async function markAll(): Promise<void> {
  try {
    await markAllAsRead();
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to mark all notifications');
  }
}

async function remove(notificationId: string): Promise<void> {
  try {
    await removeNotification(notificationId);
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to delete notification');
  }
}

function refresh(): void {
  void fetchNotifications();
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside);
  startPolling();
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleClickOutside);
  stopPolling();
});
</script>

<style scoped>
.notification-bell {
  position: relative;
}

.bell-button {
  position: relative;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  padding: 4px 8px;
}

.badge {
  position: absolute;
  top: -2px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #dc3545;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dropdown {
  position: absolute;
  top: 36px;
  right: 0;
  width: 380px;
  max-height: 480px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  z-index: 1200;
}

.dropdown-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
  position: sticky;
  top: 0;
  background: #fff;
}

.dropdown-actions {
  display: flex;
  gap: 10px;
}

.link-button {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  font-size: 13px;
  padding: 0;
}

.link-button:hover {
  text-decoration: underline;
}

.state {
  padding: 24px 16px;
  text-align: center;
  color: #666;
}

.state.error {
  color: #dc3545;
}

.list {
  display: flex;
  flex-direction: column;
}

.item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}

.item:hover {
  background: #f8f9fa;
}

.item.unread {
  background: #eef6ff;
}

.item.unread:hover {
  background: #e3efff;
}

.item-content {
  min-width: 0;
  flex: 1;
}

.item-title {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 4px;
  word-break: break-word;
}

.item-body {
  color: #555;
  font-size: 13px;
  margin-bottom: 6px;
  word-break: break-word;
}

.item-meta {
  color: #999;
  font-size: 12px;
}

.delete-button {
  background: none;
  border: none;
  color: #999;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  padding: 0 4px;
  align-self: flex-start;
}

.delete-button:hover {
  color: #dc3545;
}
</style>
