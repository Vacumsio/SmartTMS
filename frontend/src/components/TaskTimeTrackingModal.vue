<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal-header">
        <h3>Time Tracking</h3>
        <span class="task-title">{{ task.title }}</span>
      </div>

      <div class="time-summary">
        <div class="time-stat">
          <span class="time-stat-value">{{
            formatMinutes(task.estimateMinutes)
          }}</span>
          <span class="time-stat-label">Estimated</span>
        </div>
        <div class="time-stat">
          <span class="time-stat-value spent">{{
            formatMinutes(totalSpent)
          }}</span>
          <span class="time-stat-label">Spent</span>
        </div>
        <div class="time-stat">
          <span class="time-stat-value" :class="remainingClass">
            {{ formatMinutes(remaining) }}
          </span>
          <span class="time-stat-label">Remaining</span>
        </div>
      </div>

      <div v-if="loading" class="loading">Loading...</div>
      <div v-else-if="error" class="error">{{ error }}</div>

      <div v-else class="time-tracking-content">
        <div class="log-time-section">
          <h4>Log Time</h4>

          <form class="log-form" @submit.prevent="submitEntry">
            <div class="form-row">
              <div class="form-group duration-group">
                <label>Duration *</label>
                <input
                  v-model="form.duration"
                  type="text"
                  placeholder="e.g. 1h 30m or 90"
                  required
                />
                <span class="duration-hint">
                  {{ durationPreview }}
                </span>
              </div>

              <div class="form-group date-group">
                <label>Date</label>
                <input v-model="form.loggedAt" type="date" />
              </div>
            </div>

            <div class="form-group">
              <label>Description</label>
              <input
                v-model="form.description"
                type="text"
                placeholder="What did you work on?"
                maxlength="1000"
              />
            </div>

            <button
              type="submit"
              class="btn-primary"
              :disabled="!isFormValid || submitting"
            >
              {{ submitting ? 'Logging...' : 'Log Time' }}
            </button>
          </form>
        </div>

        <div class="entries-section">
          <h4>Time Entries ({{ entries.length }})</h4>

          <div v-if="entries.length === 0" class="empty">
            No time logged yet.
          </div>

          <div v-else class="entries-list">
            <div v-for="entry in entries" :key="entry.id" class="entry-item">
              <div v-if="editingEntryId === entry.id" class="entry-edit">
                <div class="form-row">
                  <input
                    v-model="editForm.duration"
                    type="text"
                    placeholder="1h 30m"
                  />
                  <input v-model="editForm.loggedAt" type="date" />
                </div>
                <input
                  v-model="editForm.description"
                  type="text"
                  placeholder="Description"
                />
                <div class="edit-actions">
                  <button class="btn-cancel" @click="cancelEdit">Cancel</button>
                  <button class="btn-save" @click="saveEdit(entry)">
                    Save
                  </button>
                </div>
              </div>

              <template v-else>
                <div class="entry-main">
                  <div class="entry-avatar">
                    {{ entry.user ? getInitials(entry.user.name) : '?' }}
                  </div>
                  <div class="entry-info">
                    <div class="entry-top">
                      <span class="entry-author">{{
                        entry.user?.name || 'Unknown'
                      }}</span>
                      <span class="entry-duration">{{
                        formatMinutes(entry.durationMinutes)
                      }}</span>
                    </div>
                    <div v-if="entry.description" class="entry-description">
                      {{ entry.description }}
                    </div>
                    <div class="entry-date">
                      {{ formatDateTime(entry.loggedAt) }}
                    </div>
                  </div>
                </div>

                <div class="entry-actions">
                  <button
                    v-if="canEdit(entry)"
                    class="btn-action"
                    @click="startEdit(entry)"
                  >
                    Edit
                  </button>
                  <button
                    v-if="canEdit(entry)"
                    class="btn-action danger"
                    @click="removeEntry(entry.id)"
                  >
                    Delete
                  </button>
                </div>
              </template>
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
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTimeEntries } from '../composables/useTimeEntries';
import { useProjectMembers } from '../composables/useProjectMembers';
import { useAuthStore } from '../stores/auth';
import {
  formatMinutes,
  parseDurationInput,
  getInitials,
  formatDateTime,
} from '../utils/time';
import type { Task, TimeEntry } from '../types';

const props = defineProps<{
  task: Task;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'updated'): void;
}>();

const route = useRoute();
const authStore = useAuthStore();
const projectId = computed(() => route.params.projectId as string);

const {
  entries,
  loading,
  error,
  fetchEntries,
  createEntry,
  updateEntry,
  deleteEntry,
} = useTimeEntries(projectId.value, props.task.id);

const { myRole, fetchMembers } = useProjectMembers(projectId.value);

const currentUserId = computed(() => authStore.user?.id || '');

const form = reactive({
  duration: '',
  description: '',
  loggedAt: '',
});

const editForm = reactive({
  duration: '',
  description: '',
  loggedAt: '',
});

const editingEntryId = ref<string | null>(null);
const submitting = ref(false);

const totalSpent = computed(() =>
  entries.value.reduce((sum, e) => sum + e.durationMinutes, 0),
);

const remaining = computed(() => {
  if (props.task.estimateMinutes === null) return null;
  return Math.max(0, props.task.estimateMinutes - totalSpent.value);
});

const remainingClass = computed(() => {
  if (remaining.value === null) return '';
  if (remaining.value === 0) return 'zero';
  if (
    props.task.estimateMinutes !== null &&
    totalSpent.value > props.task.estimateMinutes
  ) {
    return 'over';
  }
  return '';
});

const parsedDuration = computed(() => parseDurationInput(form.duration));

const durationPreview = computed(() => {
  if (!form.duration) return '';
  const minutes = parsedDuration.value;
  if (minutes === null) return 'Invalid format';
  return `= ${formatMinutes(minutes)}`;
});

const isFormValid = computed(() => {
  return parsedDuration.value !== null && parsedDuration.value > 0;
});

onMounted(async () => {
  await Promise.all([fetchMembers(), fetchEntries()]);
});

function canEdit(entry: TimeEntry) {
  return entry.userId === currentUserId.value || myRole.value === 'owner';
}

async function submitEntry() {
  const durationMinutes = parsedDuration.value;
  if (durationMinutes === null || durationMinutes <= 0) return;

  submitting.value = true;

  try {
    await createEntry({
      durationMinutes,
      description: form.description || undefined,
      loggedAt: form.loggedAt || undefined,
    });

    form.duration = '';
    form.description = '';
    form.loggedAt = '';

    emit('updated');
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to log time');
  } finally {
    submitting.value = false;
  }
}

function startEdit(entry: TimeEntry) {
  editingEntryId.value = entry.id;
  editForm.duration = formatMinutes(entry.durationMinutes);
  editForm.description = entry.description || '';
  editForm.loggedAt = entry.loggedAt ? entry.loggedAt.slice(0, 10) : '';
}

function cancelEdit() {
  editingEntryId.value = null;
  editForm.duration = '';
  editForm.description = '';
  editForm.loggedAt = '';
}

async function saveEdit(entry: TimeEntry) {
  const durationMinutes = parseDurationInput(editForm.duration);
  if (durationMinutes === null || durationMinutes <= 0) {
    alert('Invalid duration format');
    return;
  }

  try {
    await updateEntry(entry.id, {
      durationMinutes,
      description: editForm.description || undefined,
      loggedAt: editForm.loggedAt || undefined,
    });
    cancelEdit();
    emit('updated');
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to update entry');
  }
}

async function removeEntry(entryId: string) {
  if (!confirm('Delete this time entry?')) return;

  try {
    await deleteEntry(entryId);
    emit('updated');
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to delete entry');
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
  width: 680px;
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

.time-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  padding: 16px 24px;
  background: #f8f9fa;
  border-bottom: 1px solid #e0e0e0;
}

.time-stat {
  text-align: center;
}

.time-stat-value {
  display: block;
  font-size: 22px;
  font-weight: 700;
  color: #333;
}

.time-stat-value.spent {
  color: #007bff;
}

.time-stat-value.zero {
  color: #28a745;
}

.time-stat-value.over {
  color: #dc3545;
}

.time-stat-label {
  font-size: 12px;
  color: #666;
  text-transform: uppercase;
}

.time-tracking-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px;
}

.log-time-section {
  margin-bottom: 24px;
}

.log-time-section h4,
.entries-section h4 {
  margin-bottom: 12px;
}

.log-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.duration-group {
  position: relative;
}

.duration-hint {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #666;
}

.btn-primary {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  align-self: flex-start;
}

.btn-primary:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.empty {
  color: #999;
  text-align: center;
  padding: 24px;
}

.entries-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.entry-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
}

.entry-main {
  display: flex;
  gap: 12px;
  flex: 1;
}

.entry-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #007bff;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.entry-info {
  flex: 1;
  min-width: 0;
}

.entry-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
}

.entry-author {
  font-weight: 600;
  font-size: 13px;
}

.entry-duration {
  color: #007bff;
  font-weight: 600;
  font-size: 13px;
}

.entry-description {
  color: #333;
  font-size: 13px;
  margin-bottom: 2px;
}

.entry-date {
  color: #999;
  font-size: 11px;
}

.entry-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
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

.entry-edit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.entry-edit input {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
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
