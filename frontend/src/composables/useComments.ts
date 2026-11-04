import { ref } from 'vue';
import { api } from '../api/client';
import type { TaskComment } from '../types';

export function useComments(projectId: string, taskId: string) {
  const comments = ref<TaskComment[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchComments() {
    loading.value = true;
    error.value = null;

    try {
      comments.value = await api.get<TaskComment[]>(
        `/projects/${projectId}/tasks/${taskId}/comments`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function createComment(body: string) {
    error.value = null;

    try {
      const comment = await api.post<TaskComment>(
        `/projects/${projectId}/tasks/${taskId}/comments`,
        { body },
      );
      await fetchComments();
      return comment;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateComment(commentId: string, body: string) {
    error.value = null;

    try {
      const comment = await api.patch<TaskComment>(
        `/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
        { body },
      );
      await fetchComments();
      return comment;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteComment(commentId: string) {
    error.value = null;

    try {
      await api.delete(
        `/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
      );
      comments.value = comments.value.filter((c) => c.id !== commentId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    comments,
    loading,
    error,
    fetchComments,
    createComment,
    updateComment,
    deleteComment,
  };
}
