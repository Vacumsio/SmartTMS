import { ref } from 'vue';
import { api } from '../api/client';
import type { Tag } from '../types';

export function useTags(projectId: string) {
  const tags = ref<Tag[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchTags() {
    loading.value = true;
    error.value = null;

    try {
      tags.value = await api.get<Tag[]>(`/projects/${projectId}/tags`);
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function createTag(data: { name: string; color?: string }) {
    error.value = null;

    try {
      const tag = await api.post<Tag>(`/projects/${projectId}/tags`, data);
      await fetchTags();
      return tag;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateTag(
    tagId: string,
    data: { name?: string; color?: string },
  ) {
    error.value = null;

    try {
      const tag = await api.patch<Tag>(
        `/projects/${projectId}/tags/${tagId}`,
        data,
      );
      await fetchTags();
      return tag;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteTag(tagId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/tags/${tagId}`);
      tags.value = tags.value.filter((t) => t.id !== tagId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function addTagToTask(taskId: string, tagId: string) {
    error.value = null;

    try {
      await api.post(`/projects/${projectId}/tasks/${taskId}/tags/${tagId}`);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function removeTagFromTask(taskId: string, tagId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/tasks/${taskId}/tags/${tagId}`);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function getTaskTags(taskId: string) {
    return api.get<Tag[]>(`/projects/${projectId}/tasks/${taskId}/tags`);
  }

  return {
    tags,
    loading,
    error,
    fetchTags,
    createTag,
    updateTag,
    deleteTag,
    addTagToTask,
    removeTagFromTask,
    getTaskTags,
  };
}
