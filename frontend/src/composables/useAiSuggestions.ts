import { ref } from 'vue';
import { api } from '../api/client';

export interface Suggestion {
  testCaseId: string;
  title: string;
  similarityScore: number; // От 0 до 1
}

export function useAiSuggestions() {
  const suggestions = ref<Suggestion[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchSuggestions(projectId: string, taskId: string) {
    loading.value = true;
    error.value = null;
    suggestions.value = [];

    try {
      const response = await api.get<{ suggestions: Suggestion[] }>(
        `/projects/${projectId}/tasks/${taskId}/suggestions`,
      );
      suggestions.value = response.suggestions;
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to load suggestions';
    } finally {
      loading.value = false;
    }
  }

  return {
    suggestions,
    loading,
    error,
    fetchSuggestions,
  };
}
