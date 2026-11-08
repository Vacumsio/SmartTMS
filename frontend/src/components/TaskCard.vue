<template>
  <div
    class="task-card"
    :class="`priority-${task.priority.toLowerCase()}`"
    :draggable="canEdit"
    @dragstart="$emit('dragstart', $event)"
  >
    <div class="task-header">
      <span class="task-type-badge" :class="task.taskType.toLowerCase()">
        {{ task.taskType }}
      </span>
      <span
        v-if="task._count && task._count.children > 0"
        class="children-count"
      >
        {{ task._count.children }} sub
      </span>
    </div>

    <div class="task-title">{{ task.title }}</div>

    <div v-if="task.parent" class="task-parent">↳ {{ task.parent.title }}</div>

    <div v-if="task.sprintId" class="task-sprint">🏃 In Sprint</div>

    <div v-if="task.assignee" class="task-assignee">
      👤 {{ task.assignee.name }}
    </div>

    <div v-if="task.tags && task.tags.length > 0" class="task-tags">
      <span
        v-for="tag in task.tags"
        :key="tag.id"
        class="tag-badge"
        :style="tag.color ? { backgroundColor: tag.color } : {}"
      >
        {{ tag.name }}
      </span>
    </div>

    <div v-if="hasTimeInfo" class="task-time">
      ⏱ {{ formatMinutes(task.timeSpentMinutes) }}
      <template v-if="task.estimateMinutes !== null">
        / {{ formatMinutes(task.estimateMinutes) }}
      </template>
    </div>

    <div v-if="task.description" class="task-description">
      {{ task.description }}
    </div>

    <div class="task-footer">
      <span class="priority-badge">{{ task.priority }}</span>

      <div v-if="canEdit" class="task-actions">
        <button @click.stop="$emit('time-tracking', task)">Time</button>
        <button @click.stop="$emit('attachments', task)">Files</button>
        <button @click.stop="$emit('comments', task)">Comments</button>
        <button @click.stop="$emit('links', task)">Links</button>

        <select
          v-if="sprintFilter === 'backlog'"
          class="sprint-select"
          :value="''"
          @change="onAddToSprint($event)"
        >
          <option value="" disabled>→ Sprint</option>
          <option
            v-for="sprint in availableSprints"
            :key="sprint.id"
            :value="sprint.id"
          >
            {{ sprint.name }}
          </option>
        </select>

        <button
          v-if="task.sprintId"
          class="danger"
          @click.stop="$emit('remove-from-sprint', task.id)"
        >
          ← Backlog
        </button>

        <button @click.stop="$emit('edit', task)">Edit</button>
        <button class="danger" @click.stop="$emit('delete', task)">
          Delete
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Task, Sprint } from '../types';
import { formatMinutes } from '../utils/time';

const props = defineProps<{
  task: Task;
  canEdit: boolean;
  sprintFilter: string;
  availableSprints: Sprint[];
}>();

const emit = defineEmits<{
  (e: 'dragstart', event: DragEvent): void;
  (e: 'edit', task: Task): void;
  (e: 'delete', task: Task): void;
  (e: 'links', task: Task): void;
  (e: 'comments', task: Task): void;
  (e: 'attachments', task: Task): void;
  (e: 'time-tracking', task: Task): void;
  (e: 'add-to-sprint', taskId: string, sprintId: string): void;
  (e: 'remove-from-sprint', taskId: string): void;
}>();

const hasTimeInfo = computed(() => {
  return props.task.timeSpentMinutes > 0 || props.task.estimateMinutes !== null;
});

function onAddToSprint(event: Event) {
  const select = event.target as HTMLSelectElement;
  if (select.value) {
    emit('add-to-sprint', props.task.id, select.value);
  }
}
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

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.task-type-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
  font-weight: 600;
}

.task-type-badge.epic {
  background: #e8d5f5;
  color: #7b2cbf;
}

.task-type-badge.story {
  background: #d5e8f5;
  color: #1d6fa5;
}

.task-type-badge.task {
  background: #e8f5d5;
  color: #4a7c1d;
}

.task-type-badge.subtask {
  background: #f5f5f5;
  color: #666;
}

.children-count {
  font-size: 11px;
  color: #999;
}

.task-title {
  font-weight: 500;
  margin-bottom: 8px;
}

.task-parent {
  font-size: 12px;
  color: #888;
  margin-bottom: 6px;
  font-style: italic;
}

.task-sprint {
  font-size: 12px;
  color: #28a745;
  margin-bottom: 6px;
}

.task-assignee {
  font-size: 12px;
  color: #555;
  margin-bottom: 6px;
}

.task-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}

.tag-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 3px;
  background: #e9ecef;
  color: #495057;
}

.task-time {
  font-size: 12px;
  color: #666;
  margin-bottom: 6px;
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
  flex-wrap: wrap;
  gap: 8px;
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
  align-items: center;
  flex-wrap: wrap;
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

.sprint-select {
  padding: 2px 4px;
  border: 1px solid #ddd;
  border-radius: 3px;
  font-size: 11px;
  max-width: 100px;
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
