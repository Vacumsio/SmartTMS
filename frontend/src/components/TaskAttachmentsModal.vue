<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal-header">
        <h3>Attachments</h3>
        <span class="task-title">{{ task.title }}</span>
      </div>

      <div v-if="loading" class="loading">Loading...</div>
      <div v-else-if="error" class="error">{{ error }}</div>

      <div v-else class="attachments-content">
        <div class="upload-section">
          <input
            ref="fileInputRef"
            type="file"
            class="file-input-hidden"
            @change="onFileSelected"
          />

          <button
            class="btn-upload"
            :disabled="uploading"
            @click="triggerFileSelect"
          >
            {{ uploading ? 'Uploading...' : '+ Upload File' }}
          </button>

          <span class="upload-hint">Max 10 MB</span>
        </div>

        <div v-if="attachments.length === 0" class="empty">
          No attachments yet. Upload your first file!
        </div>

        <div v-else class="attachments-list">
          <div
            v-for="attachment in attachments"
            :key="attachment.id"
            class="attachment-item"
          >
            <div class="attachment-icon">
              <span v-if="isImage(attachment.mimeType)">🖼️</span>
              <span v-else-if="isPdf(attachment.mimeType)">📄</span>
              <span v-else-if="isArchive(attachment.mimeType)">📦</span>
              <span v-else>📎</span>
            </div>

            <div class="attachment-info">
              <button class="attachment-name" @click="download(attachment)">
                {{ attachment.originalName }}
              </button>
              <div class="attachment-meta">
                {{ formatSize(attachment.sizeBytes) }}
                ·
                {{ formatDate(attachment.createdAt) }}
                <span v-if="attachment.uploadedBy">
                  ·
                  {{ attachment.uploadedBy.name }}
                </span>
              </div>
            </div>

            <div class="attachment-actions">
              <button
                class="btn-action"
                :disabled="downloading"
                @click="download(attachment)"
              >
                {{ downloading ? 'Downloading...' : 'Download' }}
              </button>
              <button
                v-if="canDelete(attachment)"
                class="btn-action danger"
                @click="removeAttachment(attachment.id)"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn-close" @click="$emit('close')">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAttachments } from '../composables/useAttachments';
import { useProjectMembers } from '../composables/useProjectMembers';
import { useAuthStore } from '../stores/auth';
import type { Task, TaskAttachment } from '../types';

const props = defineProps<{
  task: Task;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const route = useRoute();
const authStore = useAuthStore();
const projectId = computed(() => route.params.projectId as string);

const {
  attachments,
  loading,
  uploading,
  downloading,
  error,
  fetchAttachments,
  uploadAttachment,
  downloadAttachment,
  deleteAttachment,
} = useAttachments(projectId.value, props.task.id);

const { myRole, fetchMembers } = useProjectMembers(projectId.value);

const fileInputRef = ref<HTMLInputElement | null>(null);
const currentUserId = computed(() => authStore.user?.id || '');

onMounted(async () => {
  await Promise.all([fetchMembers(), fetchAttachments()]);
});

function triggerFileSelect() {
  fileInputRef.value?.click();
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  if (!file) return;

  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    alert('File size exceeds 10 MB limit');
    input.value = '';
    return;
  }

  try {
    await uploadAttachment(file);
    input.value = '';
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to upload file');
    input.value = '';
  }
}

async function download(attachment: TaskAttachment) {
  try {
    await downloadAttachment(attachment);
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to download file');
  }
}

function canDelete(attachment: TaskAttachment) {
  return (
    attachment.uploadedById === currentUserId.value || myRole.value === 'owner'
  );
}

async function removeAttachment(attachmentId: string) {
  if (!confirm('Delete this attachment?')) return;

  try {
    await deleteAttachment(attachmentId);
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to delete attachment');
  }
}

function isImage(mimeType: string) {
  return mimeType.startsWith('image/');
}

function isPdf(mimeType: string) {
  return mimeType === 'application/pdf';
}

function isArchive(mimeType: string) {
  return (
    mimeType.includes('zip') ||
    mimeType.includes('rar') ||
    mimeType.includes('7z') ||
    mimeType.includes('tar') ||
    mimeType.includes('gz')
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString();
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #fff;
  border-radius: 8px;
  width: 640px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e0e0e0;
}

.modal-header h3 {
  margin: 0 0 4px 0;
}

.task-title {
  color: #666;
  font-size: 14px;
}

.attachments-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px;
}

.upload-section {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.file-input-hidden {
  display: none;
}

.btn-upload {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-upload:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.upload-hint {
  color: #999;
  font-size: 12px;
}

.empty {
  color: #999;
  text-align: center;
  padding: 40px;
}

.attachments-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attachment-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
}

.attachment-icon {
  font-size: 24px;
  width: 40px;
  text-align: center;
}

.attachment-info {
  flex: 1;
  min-width: 0;
}

.attachment-name {
  font-weight: 500;
  color: #007bff;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  padding: 0;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.attachment-name:hover {
  text-decoration: underline;
}

.attachment-meta {
  color: #999;
  font-size: 12px;
  margin-top: 2px;
}

.attachment-actions {
  display: flex;
  gap: 12px;
  flex-shrink: 0;
}

.btn-action {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  font-size: 13px;
}

.btn-action:disabled {
  color: #999;
  cursor: not-allowed;
}

.btn-action.danger {
  color: #dc3545;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: flex-end;
}

.btn-close {
  padding: 8px 16px;
  background: #e9ecef;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.loading {
  color: #666;
  text-align: center;
  padding: 20px;
}

.error {
  color: #dc3545;
  text-align: center;
  padding: 20px;
}
</style>
