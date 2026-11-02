<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>{{ isEdit ? 'Edit Task' : 'Create Task' }}</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Title *</label>
          <input v-model="form.title" required />
        </div>

        <div class="form-group">
          <label>Description</label>
          <textarea v-model="form.description" rows="3"></textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Type</label>
            <select v-model="form.taskType">
              <option value="EPIC">Epic</option>
              <option value="STORY">Story</option>
              <option value="TASK">Task</option>
              <option value="SUBTASK">Sub-task</option>
            </select>
          </div>

          <div class="form-group">
            <label>Parent</label>
            <select v-model="form.parentId">
              <option value="">None</option>
              <option
                v-for="task in availableParents"
                :key="task.id"
                :value="task.id"
              >
                [{{ task.taskType }}] {{ task.title }}
              </option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Status</label>
            <select v-model="form.status">
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          <div class="form-group">
            <label>Priority</label>
            <select v-model="form.priority">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        <div v-if="error" class="error">{{ error }}</div>

        <div class="modal-actions">
          <button type="button" @click="$emit('close')">Cancel</button>
          <button type="submit" :disabled="loading">
            {{ loading ? 'Saving...' : 'Save' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTasks } from '../composables/useTasks';
import type { Task, TaskPriority, TaskStatus, TaskType } from '../types';

const props = defineProps<{
  task: Task | null;
  defaultStatus: TaskStatus;
  defaultSprintId: string | null;
  allTasks: Task[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { createTask, updateTask } = useTasks(projectId.value);

const isEdit = computed(() => !!props.task);

const availableParents = computed(() => {
  return props.allTasks.filter((t) => {
    if (props.task && t.id === props.task.id) return false;
    if (props.task && t.parentId === props.task.id) return false;
    return true;
  });
});

const form = reactive({
  title: props.task?.title || '',
  description: props.task?.description || '',
  status: props.task?.status || props.defaultStatus,
  priority: props.task?.priority || ('MEDIUM' as TaskPriority),
  taskType: props.task?.taskType || ('TASK' as TaskType),
  parentId: props.task?.parentId || '',
});

const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    const payload = {
      title: form.title,
      description: form.description || undefined,
      status: form.status,
      priority: form.priority,
      taskType: form.taskType,
      parentId: form.parentId || undefined,
      sprintId: props.defaultSprintId || undefined,
    };

    if (props.task) {
      await updateTask(props.task.id, {
        ...payload,
        parentId: form.parentId || null,
      });
    } else {
      await createTask(payload);
    }

    emit('saved');
  } catch (e: any) {
    error.value = e.message;
  } finally {
    loading.value = false;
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
  width: 560px;
  max-height: 90vh;
  overflow-y: auto;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 500;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.error {
  color: #dc3545;
  margin-bottom: 12px;
}
</style>
