<template>
  <div class="column" @dragover.prevent @drop="onDrop">
    <div class="column-header">
      <h3>{{ title }} ({{ tasks.length }})</h3>
      <button
        v-if="canEdit"
        class="add-btn"
        @click="$emit('create-task', status)"
      >
        +
      </button>
    </div>

    <div class="column-body" @dragover.prevent>
      <TaskCard
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        :can-edit="canEdit"
        :sprint-filter="sprintFilter"
        :available-sprints="availableSprints"
        @dragstart="onDragStart(task, $event)"
        @edit="$emit('edit-task', $event)"
        @delete="$emit('delete-task', $event)"
        @links="$emit('links-task', $event)"
        @comments="$emit('comments-task', $event)"
        @attachments="$emit('attachments-task', $event)"
        @time-tracking="$emit('time-tracking-task', $event)"
        @add-to-sprint="
          (taskId, sprintId) => $emit('add-to-sprint', taskId, sprintId)
        "
        @remove-from-sprint="$emit('remove-from-sprint', $event)"
      />

      <div v-if="tasks.length === 0" class="empty">Drop tasks here</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Task, TaskStatus, Sprint } from '../types';
import TaskCard from './TaskCard.vue';

const props = defineProps<{
  title: string;
  status: TaskStatus;
  tasks: Task[];
  canEdit: boolean;
  sprintFilter: string;
  availableSprints: Sprint[];
}>();

const emit = defineEmits<{
  (e: 'drop-task', taskId: string, status: TaskStatus, sortOrder: number): void;
  (e: 'create-task', status: TaskStatus): void;
  (e: 'edit-task', task: Task): void;
  (e: 'delete-task', task: Task): void;
  (e: 'links-task', task: Task): void;
  (e: 'comments-task', task: Task): void;
  (e: 'attachments-task', task: Task): void;
  (e: 'time-tracking-task', task: Task): void;
  (e: 'add-to-sprint', taskId: string, sprintId: string): void;
  (e: 'remove-from-sprint', taskId: string): void;
}>();

function onDragStart(task: Task, event: DragEvent) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', task.id);
    event.dataTransfer.effectAllowed = 'move';
  }
}

function onDrop(event: DragEvent) {
  event.preventDefault();

  if (!props.canEdit) return;

  const taskId = event.dataTransfer?.getData('text/plain');
  if (!taskId) return;

  const maxSortOrder =
    props.tasks.length > 0
      ? Math.max(...props.tasks.map((t) => t.sortOrder))
      : 0;

  const newSortOrder = maxSortOrder + 1000;

  emit('drop-task', taskId, props.status, newSortOrder);
}
</script>

<style scoped>
.column {
  background: #f4f5f7;
  border-radius: 8px;
  padding: 12px;
  min-height: 300px;
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.column-header h3 {
  margin: 0;
  font-size: 14px;
  text-transform: uppercase;
  color: #666;
}

.add-btn {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 4px;
  background: #e0e0e0;
  cursor: pointer;
}

.add-btn:hover {
  background: #d0d0d0;
}

.column-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 200px;
}

.empty {
  color: #999;
  text-align: center;
  padding: 20px;
  font-size: 13px;
}
</style>
