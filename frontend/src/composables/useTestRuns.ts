import { ref } from 'vue';
import { api } from '../api/client';
import type {
  TestRun,
  TestRunWithDetails,
  TestResultStatus,
  TestRunStatus,
} from '../types';

export function useTestRuns(projectId: string) {
  const testRuns = ref<TestRun[]>([]);
  const currentRun = ref<TestRunWithDetails | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchRuns() {
    loading.value = true;
    error.value = null;

    try {
      testRuns.value = await api.get<TestRun[]>(
        `/projects/${projectId}/test-runs`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function fetchRun(runId: string) {
    loading.value = true;
    error.value = null;

    try {
      currentRun.value = await api.get<TestRunWithDetails>(
        `/projects/${projectId}/test-runs/${runId}`,
      );
      return currentRun.value;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  }

  async function createRun(data: { name: string }) {
    error.value = null;

    try {
      return await api.post<TestRunWithDetails>(
        `/projects/${projectId}/test-runs`,
        {
          name: data.name,
          source: 'MANUAL',
          status: 'CREATED',
        },
      );
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateRun(
    runId: string,
    data: {
      name?: string;
      status?: TestRunStatus;
      startedAt?: string;
      finishedAt?: string;
    },
  ) {
    error.value = null;

    try {
      return await api.patch<TestRun>(
        `/projects/${projectId}/test-runs/${runId}`,
        data,
      );
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function addResult(
    runId: string,
    data: {
      testCaseId: string;
      status: TestResultStatus;
      durationMs?: number;
      errorMessage?: string;
    },
  ) {
    error.value = null;

    try {
      currentRun.value = await api.post<TestRunWithDetails>(
        `/projects/${projectId}/test-runs/${runId}/results`,
        data,
      );
      return currentRun.value;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteRun(runId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/test-runs/${runId}`);
      testRuns.value = testRuns.value.filter((run) => run.id !== runId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    testRuns,
    currentRun,
    loading,
    error,
    fetchRuns,
    fetchRun,
    createRun,
    updateRun,
    addResult,
    deleteRun,
  };
}
