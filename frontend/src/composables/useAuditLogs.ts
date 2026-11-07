import { ref } from 'vue';
import { api } from '../api/client';
import type { AuditLog, AuditEntityType, AuditAction } from '../types';

export interface AuditLogFilters {
  entityType?: AuditEntityType;
  action?: AuditAction;
  userId?: string;
  entityId?: string;
  limit?: number;
  offset?: number;
}

export interface AuditLogResponse {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
}

export function useAuditLogs(projectId: string) {
  const logs = ref<AuditLog[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchLogs(filters: AuditLogFilters = {}): Promise<void> {
    loading.value = true;
    error.value = null;

    try {
      const params = new URLSearchParams();

      if (filters.entityType) params.append('entityType', filters.entityType);
      if (filters.action) params.append('action', filters.action);
      if (filters.userId) params.append('userId', filters.userId);
      if (filters.entityId) params.append('entityId', filters.entityId);
      if (filters.limit) params.append('limit', String(filters.limit));
      if (filters.offset) params.append('offset', String(filters.offset));

      const queryString = params.toString();
      const url = queryString
        ? `/projects/${projectId}/audit-logs?${queryString}`
        : `/projects/${projectId}/audit-logs`;

      const response = await api.get<AuditLogResponse>(url);
      logs.value = response.items;
      total.value = response.total;
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch audit logs';
    } finally {
      loading.value = false;
    }
  }

  async function fetchLogsForEntity(
    entityType: AuditEntityType,
    entityId: string,
  ): Promise<void> {
    loading.value = true;
    error.value = null;

    try {
      logs.value = await api.get<AuditLog[]>(
        `/projects/${projectId}/audit-logs/entity/${entityType}/${entityId}`,
      );
      total.value = logs.value.length;
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch audit logs';
    } finally {
      loading.value = false;
    }
  }

  return {
    logs,
    total,
    loading,
    error,
    fetchLogs,
    fetchLogsForEntity,
  };
}
