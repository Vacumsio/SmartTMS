import { ref } from 'vue';
import { api } from '../api/client';
import type { TaskAttachment } from '../types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

export function useAttachments(projectId: string, taskId: string) {
  const attachments = ref<TaskAttachment[]>([]);
  const loading = ref(false);
  const uploading = ref(false);
  const downloading = ref(false);
  const error = ref<string | null>(null);

  async function fetchAttachments() {
    loading.value = true;
    error.value = null;

    try {
      attachments.value = await api.get<TaskAttachment[]>(
        `/projects/${projectId}/tasks/${taskId}/attachments`,
      );
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to fetch attachments';
    } finally {
      loading.value = false;
    }
  }

  async function uploadAttachment(file: File): Promise<TaskAttachment> {
    uploading.value = true;
    error.value = null;

    try {
      const formData = new FormData();
      formData.append('file', file);

      const attachment = await api.post<TaskAttachment>(
        `/projects/${projectId}/tasks/${taskId}/attachments`,
        formData,
      );

      attachments.value.unshift(attachment);
      return attachment;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to upload file';
      error.value = message;
      throw e;
    } finally {
      uploading.value = false;
    }
  }

  async function downloadAttachment(attachment: TaskAttachment) {
    downloading.value = true;
    error.value = null;

    try {
      const token = localStorage.getItem('api_token');

      const response = await fetch(
        `${API_BASE_URL}/projects/${projectId}/attachments/${attachment.id}/download`,
        {
          method: 'GET',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.message || `Download failed: ${response.status}`,
        );
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = attachment.originalName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
      }, 100);
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : 'Failed to download file';
      error.value = message;
      throw e;
    } finally {
      downloading.value = false;
    }
  }

  async function deleteAttachment(attachmentId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/attachments/${attachmentId}`);
      attachments.value = attachments.value.filter(
        (a) => a.id !== attachmentId,
      );
    } catch (e: unknown) {
      error.value =
        e instanceof Error ? e.message : 'Failed to delete attachment';
      throw e;
    }
  }

  return {
    attachments,
    loading,
    uploading,
    downloading,
    error,
    fetchAttachments,
    uploadAttachment,
    downloadAttachment,
    deleteAttachment,
  };
}
