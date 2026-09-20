import { ref } from 'vue';
import { api } from '../api/client';
import type { TestCase } from '../types';

export function useTestCases(projectId: string) {
  const testCases = ref<TestCase[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchTestCases(suiteId?: string) {
    loading.value = true;
    error.value = null;
    try {
      const query = suiteId ? `?suiteId=${suiteId}` : '';
      testCases.value = await api.get<TestCase[]>(
        `/projects/${projectId}/test-cases${query}`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function deleteTestCase(testCaseId: string) {
    await api.delete(`/projects/${projectId}/test-cases/${testCaseId}`);
    await fetchTestCases();
  }

  return { testCases, loading, error, fetchTestCases, deleteTestCase };
}
