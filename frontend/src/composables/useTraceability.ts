import { ref } from 'vue';
import { api } from '../api/client';
import type { TraceabilityMatrix } from '../types';

export function useTraceability(projectId: string) {
  const matrix = ref<TraceabilityMatrix | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchMatrix() {
    loading.value = true;
    error.value = null;

    try {
      matrix.value = await api.get<TraceabilityMatrix>(
        `/projects/${projectId}/traceability`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function createLink(taskId: string, testCaseId: string) {
    error.value = null;

    try {
      await api.post(`/projects/${projectId}/traceability`, {
        taskId,
        testCaseId,
      });
      await fetchMatrix();
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function removeLink(linkId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/traceability/${linkId}`);
      await fetchMatrix();
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function getTestCasesForTask(taskId: string) {
    return api.get(`/projects/${projectId}/traceability/tasks/${taskId}`);
  }

  async function getTasksForTestCase(testCaseId: string) {
    return api.get(
      `/projects/${projectId}/traceability/test-cases/${testCaseId}`,
    );
  }

  return {
    matrix,
    loading,
    error,
    fetchMatrix,
    createLink,
    removeLink,
    getTestCasesForTask,
    getTasksForTestCase,
  };
}
