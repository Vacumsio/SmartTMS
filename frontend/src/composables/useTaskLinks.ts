import { ref } from 'vue';
import { api } from '../api/client';
import type { TaskLink, TaskLinkType } from '../types';

export function useTaskLinks(projectId: string, taskId: string) {
  const links = ref<TaskLink[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchLinks() {
    loading.value = true;
    error.value = null;

    try {
      links.value = await api.get<TaskLink[]>(
        `/projects/${projectId}/tasks/${taskId}/links`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function createLink(targetTaskId: string, type: TaskLinkType) {
    error.value = null;

    try {
      const link = await api.post<TaskLink>(
        `/projects/${projectId}/tasks/${taskId}/links`,
        { targetTaskId, type },
      );
      await fetchLinks();
      return link;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteLink(linkId: string) {
    error.value = null;

    try {
      await api.delete(
        `/projects/${projectId}/tasks/${taskId}/links/${linkId}`,
      );
      links.value = links.value.filter((link) => link.id !== linkId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    links,
    loading,
    error,
    fetchLinks,
    createLink,
    deleteLink,
  };
}
