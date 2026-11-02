import { ref } from 'vue';
import { api } from '../api/client';
import type { Sprint } from '../types';

export function useSprints(projectId: string) {
  const sprints = ref<Sprint[]>([]);
  const currentSprint = ref<Sprint | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchSprints() {
    loading.value = true;
    error.value = null;

    try {
      sprints.value = await api.get<Sprint[]>(`/projects/${projectId}/sprints`);
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function fetchSprint(sprintId: string) {
    loading.value = true;
    error.value = null;

    try {
      currentSprint.value = await api.get<Sprint>(
        `/projects/${projectId}/sprints/${sprintId}`,
      );
      return currentSprint.value;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  }

  async function createSprint(data: {
    name: string;
    goal?: string;
    startDate?: string;
    endDate?: string;
  }) {
    error.value = null;

    try {
      const sprint = await api.post<Sprint>(
        `/projects/${projectId}/sprints`,
        data,
      );
      await fetchSprints();
      return sprint;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateSprint(
    sprintId: string,
    data: {
      name?: string;
      goal?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    error.value = null;

    try {
      const sprint = await api.patch<Sprint>(
        `/projects/${projectId}/sprints/${sprintId}`,
        data,
      );
      await fetchSprints();
      return sprint;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteSprint(sprintId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/sprints/${sprintId}`);
      sprints.value = sprints.value.filter((s) => s.id !== sprintId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function startSprint(sprintId: string) {
    error.value = null;

    try {
      const sprint = await api.post<Sprint>(
        `/projects/${projectId}/sprints/${sprintId}/start`,
        {},
      );
      await fetchSprints();
      return sprint;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function completeSprint(
    sprintId: string,
    moveToBacklog: boolean = true,
  ) {
    error.value = null;

    try {
      const sprint = await api.post<Sprint>(
        `/projects/${projectId}/sprints/${sprintId}/complete?moveToBacklog=${moveToBacklog}`,
        {},
      );
      await fetchSprints();
      return sprint;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    sprints,
    currentSprint,
    loading,
    error,
    fetchSprints,
    fetchSprint,
    createSprint,
    updateSprint,
    deleteSprint,
    startSprint,
    completeSprint,
  };
}
