<template>
  <div
    class="task-card"
    :class="`priority-${task.priority.toLowerCase()}`"
    draggable="true"
    @dragstart="$emit('dragstart', $event)"
  >
    <div class="task-title">{{ task.title }}</div>
    <div class="task-meta">
      <span class="priority-badge">{{ task.priority }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Task } from '../types';

defineProps<{ task: Task }>();
defineEmits<{
  (e: 'dragstart', event: DragEvent): void;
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

.task-meta {
  display: flex;
  justify-content: flex-end;
}

.priority-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  background: #eee;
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
