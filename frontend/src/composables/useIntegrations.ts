import { ref } from 'vue';
import { api } from '../api/client';
import type { CiIntegration, TriggerResult } from '../types';

export function useIntegrations(projectId: string) {
  const integrations = ref<CiIntegration[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchIntegrations() {
    loading.value = true;
    error.value = null;
    try {
      integrations.value = await api.get<CiIntegration[]>(
        `/projects/${projectId}/ci-integrations`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function createIntegration(data: {
    name: string;
    provider?: string;
    baseUrl: string;
    pipelineReference?: string;
    token: string;
    enabled?: boolean;
  }) {
    const integration = await api.post<CiIntegration>(
      `/projects/${projectId}/ci-integrations`,
      data,
    );
    await fetchIntegrations();
    return integration;
  }

  async function updateIntegration(
    id: string,
    data: {
      name?: string;
      baseUrl?: string;
      pipelineReference?: string;
      token?: string;
      enabled?: boolean;
    },
  ) {
    const integration = await api.patch<CiIntegration>(
      `/projects/${projectId}/ci-integrations/${id}`,
      data,
    );
    await fetchIntegrations();
    return integration;
  }

  async function deleteIntegration(id: string) {
    await api.delete(`/projects/${projectId}/ci-integrations/${id}`);
    await fetchIntegrations();
  }

  async function triggerIntegration(id: string): Promise<TriggerResult> {
    return api.post<TriggerResult>(
      `/projects/${projectId}/ci-integrations/${id}/trigger`,
      {},
    );
  }

  return {
    integrations,
    loading,
    error,
    fetchIntegrations,
    createIntegration,
    updateIntegration,
    deleteIntegration,
    triggerIntegration,
  };
}
