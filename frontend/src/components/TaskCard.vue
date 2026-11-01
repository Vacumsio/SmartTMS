<template>
  <div
    class="task-card"
    :class="`priority-${task.priority.toLowerCase()}`"
    :draggable="canEdit"
    @dragstart="$emit('dragstart', $event)"
  >
    <div class="task-title">{{ task.title }}</div>

    <div v-if="task.description" class="task-description">
      {{ task.description }}
    </div>

    <div class="task-footer">
      <span class="priority-badge">{{ task.priority }}</span>

      <div v-if="canEdit" class="task-actions">
        <button @click.stop="$emit('edit', task)">Edit</button>
        <button class="danger" @click.stop="$emit('delete', task)">
          Delete
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Task } from '../types';

defineProps<{
  task: Task;
  canEdit: boolean;
}>();

defineEmits<{
  (e: 'dragstart', event: DragEvent): void;
  (e: 'edit', task: Task): void;
  (e: 'delete', task: Task): void;
}>();
</script>

<style scoped>
.task-card {
  background: #fff;
  border-radius: 6px;
  padding: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  cursor: grab;
  border-left: 4px solid #ccc;
}

.task-card:active {
  cursor: grabbing;
}

.task-title {
  font-weight: 500;
  margin-bottom: 8px;
}

.task-description {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
  white-space: pre-wrap;
}

.task-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.priority-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  background: #eee;
}

.task-actions {
  display: flex;
  gap: 6px;
}

.task-actions button {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  font-size: 12px;
  padding: 0;
}

.task-actions button.danger {
  color: #dc3545;
}

.priority-low {
  border-left-color: #8b8b8b;
}

.priority-medium {
  border-left-color: #ffa500;
}

.priority-high {
  border-left-color: #ff6b6b;
}

.priority-critical {
  border-left-color: #ff0000;
}
</style>
