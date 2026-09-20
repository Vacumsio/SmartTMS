<template>
  <div class="column" @dragover.prevent @drop="onDrop">
    <h3>{{ title }} ({{ tasks.length }})</h3>
    <div class="column-body" @dragover.prevent>
      <TaskCard
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        @dragstart="onDragStart(task, $event)"
      />
      <div v-if="tasks.length === 0" class="empty">Drop tasks here</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Task, TaskStatus } from '../types';
import TaskCard from './TaskCard.vue';

const props = defineProps<{
  title: string;
  status: TaskStatus;
  tasks: Task[];
}>();

const emit = defineEmits<{
  (e: 'drop-task', taskId: string, status: TaskStatus, sortOrder: number): void;
}>();

function onDragStart(task: Task, event: DragEvent) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', task.id);
    event.dataTransfer.effectAllowed = 'move';
  }
}

function onDrop(event: DragEvent) {
  event.preventDefault();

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

.column h3 {
  margin: 0 0 12px;
  font-size: 14px;
  text-transform: uppercase;
  color: #666;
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
