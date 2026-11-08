<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>Task Links</h3>
      <p class="task-title">Task: {{ task.title }}</p>

      <LoadingState v-if="loading" text="Loading data..." />
      <div v-else-if="error" class="error">{{ error }}</div>

      <div v-else>
        <div v-if="links.length === 0" class="empty">No links yet.</div>

        <table v-else class="links-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Direction</th>
              <th>Related Task</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="link in links" :key="link.id">
              <td>
                <span class="link-type-badge" :class="link.type.toLowerCase()">
                  {{ link.type }}
                </span>
              </td>
              <td>{{ link.direction }}</td>
              <td>
                [{{ link.relatedTask.taskType }}] {{ link.relatedTask.title }}
              </td>
              <td>
                <button
                  v-if="canEdit"
                  class="btn-link danger"
                  @click="removeLink(link.id)"
                >
                  Remove
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="canEdit" class="add-link-form">
          <h4>Add Link</h4>
          <div class="form-row">
            <select v-model="newLink.targetTaskId" class="input-small">
              <option value="" disabled>Select task</option>
              <option v-for="t in availableTasks" :key="t.id" :value="t.id">
                [{{ t.taskType }}] {{ t.title }}
              </option>
            </select>

            <select v-model="newLink.type" class="input-small">
              <option value="BLOCKS">Blocks</option>
              <option value="RELATES_TO">Relates To</option>
              <option value="DUPLICATES">Duplicates</option>
              <option value="DEPENDS_ON">Depends On</option>
            </select>

            <button
              class="btn-primary"
              :disabled="!newLink.targetTaskId"
              @click="addLink"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      <div class="modal-actions">
        <button @click="$emit('close')">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue';
import { useRoute } from 'vue-router';
import { useTaskLinks } from '../composables/useTaskLinks';
import type { Task, TaskLinkType } from '../types';

const props = defineProps<{
  task: Task;
  allTasks: Task[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'updated'): void;
}>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { links, loading, error, fetchLinks, createLink, deleteLink } =
  useTaskLinks(projectId.value, props.task.id);

const newLink = reactive({
  targetTaskId: '',
  type: 'BLOCKS' as TaskLinkType,
});

const availableTasks = computed(() => {
  return props.allTasks.filter((t) => t.id !== props.task.id);
});

onMounted(() => {
  fetchLinks();
});

async function addLink() {
  if (!newLink.targetTaskId) return;

  try {
    await createLink(newLink.targetTaskId, newLink.type);
    newLink.targetTaskId = '';
    emit('updated');
  } catch (e: any) {
    console.error('Add link failed', e);
  }
}

async function removeLink(linkId: string) {
  if (!confirm('Remove this link?')) return;

  try {
    await deleteLink(linkId);
    emit('updated');
  } catch (e: any) {
    console.error('Remove link failed', e);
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
  padding: 24px;
  border-radius: 8px;
  width: 640px;
  max-height: 90vh;
  overflow-y: auto;
}

.task-title {
  color: #666;
  margin-bottom: 16px;
}

.links-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 16px;
}

.links-table th,
.links-table td {
  padding: 8px;
  border: 1px solid #e0e0e0;
  text-align: left;
}

.links-table th {
  background: #f8f9fa;
}

.link-type-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
}

.link-type-badge.blocks {
  background: #ffe7e7;
  color: #dc3545;
}

.link-type-badge.relates_to {
  background: #e7f1ff;
  color: #007bff;
}

.link-type-badge.duplicates {
  background: #fff3cd;
  color: #856404;
}

.link-type-badge.depends_on {
  background: #e8d5f5;
  color: #7b2cbf;
}

.add-link-form {
  border-top: 1px solid #e0e0e0;
  padding-top: 16px;
}

.add-link-form h4 {
  margin-top: 0;
  margin-bottom: 12px;
}

.form-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.input-small {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.btn-primary {
  padding: 6px 12px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-primary:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.btn-link {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
}

.btn-link.danger {
  color: #dc3545;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.error {
  color: #dc3545;
}

.empty {
  color: #999;
  text-align: center;
  padding: 16px;
}
</style>
