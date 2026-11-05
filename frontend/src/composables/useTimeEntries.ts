import { ref } from 'vue';
import { api } from '../api/client';
import type { TimeEntry } from '../types';

export interface CreateTimeEntryPayload {
  durationMinutes: number;
  description?: string;
  loggedAt?: string;
}

export interface UpdateTimeEntryPayload {
  durationMinutes?: number;
  description?: string;
  loggedAt?: string;
}

export function useTimeEntries(projectId: string, taskId: string) {
  const entries = ref<TimeEntry[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchEntries() {
    loading.value = true;
    error.value = null;

    try {
      entries.value = await api.get<TimeEntry[]>(
        `/projects/${projectId}/tasks/${taskId}/time-entries`,
      );
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch time entries';
    } finally {
      loading.value = false;
    }
  }

  async function createEntry(data: CreateTimeEntryPayload): Promise<TimeEntry> {
    error.value = null;

    try {
      const entry = await api.post<TimeEntry>(
        `/projects/${projectId}/tasks/${taskId}/time-entries`,
        data,
      );
      entries.value.unshift(entry);
      return entry;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to log time';
      error.value = message;
      throw e;
    }
  }

  async function updateEntry(
    entryId: string,
    data: UpdateTimeEntryPayload,
  ): Promise<TimeEntry> {
    error.value = null;

    try {
      const entry = await api.patch<TimeEntry>(
        `/projects/${projectId}/time-entries/${entryId}`,
        data,
      );
      await fetchEntries();
      return entry;
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : 'Failed to update time entry';
      error.value = message;
      throw e;
    }
  }

  async function deleteEntry(entryId: string): Promise<void> {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/time-entries/${entryId}`);
      entries.value = entries.value.filter((e) => e.id !== entryId);
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : 'Failed to delete time entry';
      error.value = message;
      throw e;
    }
  }

  return {
    entries,
    loading,
    error,
    fetchEntries,
    createEntry,
    updateEntry,
    deleteEntry,
  };
}
