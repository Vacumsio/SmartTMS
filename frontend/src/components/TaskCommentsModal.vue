<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal-header">
        <h3>Comments</h3>
        <span class="task-title">{{ task.title }}</span>
      </div>

      <LoadingState v-if="loading" text="Loading data..." />
      <div v-else-if="error" class="error">{{ error }}</div>

      <div v-else class="comments-list">
        <div v-if="comments.length === 0" class="empty">
          No comments yet. Be the first to comment!
        </div>

        <div v-for="comment in comments" :key="comment.id" class="comment-item">
          <div class="comment-header">
            <div class="comment-author">
              <span class="author-avatar">{{
                getInitials(comment.author.name)
              }}</span>
              <span class="author-name">{{ comment.author.name }}</span>
              <span class="comment-date">{{
                formatDate(comment.createdAt)
              }}</span>
            </div>

            <div class="comment-actions">
              <button
                v-if="comment.author.id === currentUserId"
                class="btn-action"
                @click="startEdit(comment)"
              >
                Edit
              </button>
              <button
                v-if="canDelete(comment)"
                class="btn-action danger"
                @click="removeComment(comment.id)"
              >
                Delete
              </button>
            </div>
          </div>

          <div v-if="editingCommentId === comment.id" class="comment-edit">
            <textarea
              v-model="editBody"
              rows="3"
              class="edit-textarea"
            ></textarea>
            <div class="edit-actions">
              <button class="btn-cancel" @click="cancelEdit">Cancel</button>
              <button class="btn-save" @click="saveEdit">Save</button>
            </div>
          </div>

          <div v-else class="comment-body">{{ comment.body }}</div>
        </div>
      </div>

      <div class="comment-form">
        <textarea
          v-model="newCommentBody"
          rows="3"
          placeholder="Write a comment..."
          class="new-comment-textarea"
        ></textarea>
        <button
          class="btn-primary"
          :disabled="!newCommentBody.trim() || submitting"
          @click="submitComment"
        >
          {{ submitting ? 'Posting...' : 'Post Comment' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useComments } from '../composables/useComments';
import { useProjectMembers } from '../composables/useProjectMembers';
import { useAuthStore } from '../stores/auth';
import type { Task, TaskComment } from '../types';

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
  comments,
  loading,
  error,
  fetchComments,
  createComment,
  updateComment,
  deleteComment,
} = useComments(projectId.value, props.task.id);

const { myRole, fetchMembers } = useProjectMembers(projectId.value);

const currentUserId = computed(() => authStore.user?.id || '');

const newCommentBody = ref('');
const submitting = ref(false);

const editingCommentId = ref<string | null>(null);
const editBody = ref('');

onMounted(async () => {
  await Promise.all([fetchMembers(), fetchComments()]);
});

function canDelete(comment: TaskComment) {
  return comment.author.id === currentUserId.value || myRole.value === 'owner';
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString();
}

async function submitComment() {
  if (!newCommentBody.value.trim()) return;

  submitting.value = true;
  try {
    await createComment(newCommentBody.value.trim());
    newCommentBody.value = '';
  } catch (e: any) {
    console.error('Comment creation failed', e);
  } finally {
    submitting.value = false;
  }
}

function startEdit(comment: TaskComment) {
  editingCommentId.value = comment.id;
  editBody.value = comment.body;
}

function cancelEdit() {
  editingCommentId.value = null;
  editBody.value = '';
}

async function saveEdit() {
  if (!editingCommentId.value || !editBody.value.trim()) return;

  try {
    await updateComment(editingCommentId.value, editBody.value.trim());
    cancelEdit();
  } catch (e: any) {
    console.error('Update comment failed', e);
  }
}

async function removeComment(commentId: string) {
  if (!confirm('Delete this comment?')) return;

  try {
    await deleteComment(commentId);
  } catch (e: any) {
    console.error('Delete comment failed', e);
  }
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

.comments-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px;
}

.empty {
  color: #999;
  text-align: center;
  padding: 40px;
}

.comment-item {
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  margin-bottom: 12px;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.comment-author {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #007bff;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
}

.author-name {
  font-weight: 600;
  font-size: 14px;
}

.comment-date {
  color: #999;
  font-size: 12px;
}

.comment-actions {
  display: flex;
  gap: 8px;
}

.btn-action {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  font-size: 12px;
  padding: 0;
}

.btn-action.danger {
  color: #dc3545;
}

.comment-body {
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.comment-edit {
  margin-top: 8px;
}

.edit-textarea,
.new-comment-textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  resize: vertical;
  box-sizing: border-box;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}

.btn-cancel {
  padding: 6px 12px;
  background: #e9ecef;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-save {
  padding: 6px 12px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.comment-form {
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
}

.comment-form .btn-primary {
  margin-top: 12px;
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.comment-form .btn-primary:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.error {
  color: #dc3545;
  text-align: center;
  padding: 20px;
}
</style>
