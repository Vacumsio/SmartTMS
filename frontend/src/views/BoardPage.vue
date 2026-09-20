<template>
  <div>
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else class="board">
      <TaskColumn
        v-for="column in columns"
        :key="column.status"
        :title="column.title"
        :status="column.status"
        :tasks="tasksByStatus(column.status)"
        @drop-task="handleDrop"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useTasks } from '../composables/useTasks';
import TaskColumn from '../components/TaskColumn.vue';
import type { Task, TaskStatus } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { tasks, loading, error, fetchTasks, moveTask } = useTasks(
  projectId.value,
);

const columns: { status: TaskStatus; title: string }[] = [
  { status: 'TODO', title: 'To Do' },
  { status: 'IN_PROGRESS', title: 'In Progress' },
  { status: 'DONE', title: 'Done' },
];

onMounted(() => {
  fetchTasks();
});

function tasksByStatus(status: TaskStatus) {
  return tasks.value
    .filter((t) => t.status === status)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

async function handleDrop(
  taskId: string,
  newStatus: TaskStatus,
  newSortOrder: number,
) {
  try {
    await moveTask(taskId, newStatus, newSortOrder);
  } catch (e: any) {
    alert(`Failed to move task: ${e.message}`);
    await fetchTasks();
  }
}
</script>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  align-items: start;
}

.loading {
  color: #666;
}

.error {
  color: #dc3545;
}
</style>
