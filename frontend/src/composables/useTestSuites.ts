import { ref } from 'vue';
import { api } from '../api/client';
import type { TestSuite } from '../types';

export function useTestSuites(projectId: string) {
  const suites = ref<TestSuite[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchSuites() {
    loading.value = true;
    error.value = null;
    try {
      suites.value = await api.get<TestSuite[]>(
        `/projects/${projectId}/test-suites`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function deleteSuite(suiteId: string) {
    await api.delete(`/projects/${projectId}/test-suites/${suiteId}`);
    await fetchSuites();
  }

  return { suites, loading, error, fetchSuites, deleteSuite };
}
