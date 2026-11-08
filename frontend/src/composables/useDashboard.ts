import { ref } from 'vue';
import { api } from '../api/client';
import type { ProjectDashboard } from '../types';

export function useDashboard(projectId: string) {
  const data = ref<ProjectDashboard | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchDashboard(): Promise<void> {
    loading.value = true;
    error.value = null;

    try {
      data.value = await api.get<ProjectDashboard>(
        `/projects/${projectId}/dashboard`,
      );
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch dashboard data';
    } finally {
      loading.value = false;
    }
  }

  return {
    data,
    loading,
    error,
    fetchDashboard,
  };
}
