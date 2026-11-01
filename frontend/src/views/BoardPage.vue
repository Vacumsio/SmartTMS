<template>
  <div>
    <div class="board-header">
      <h2>Kanban Board</h2>
      <button
        v-if="canEdit"
        class="btn-primary"
        @click="openCreateTask('TODO')"
      >
        Create Task
      </button>
    </div>

    <div v-if="loadingMembers || tasksLoading" class="loading">Loading...</div>

    <template v-else>
      <div v-if="tasksError" class="error">{{ tasksError }}</div>

      <div v-else class="board">
        <TaskColumn
          v-for="column in columns"
          :key="column.status"
          :title="column.title"
          :status="column.status"
          :tasks="tasksByStatus(column.status)"
          :can-edit="canEdit"
          @drop-task="handleDrop"
          @create-task="openCreateTask"
          @edit-task="openEditTask"
          @delete-task="removeTask"
          @links-task="openLinksModal"
        />
      </div>
    </template>

    <TaskFormModal
      v-if="showTaskModal"
      :task="editingTask"
      :default-status="defaultTaskStatus"
      :all-tasks="tasks"
      @close="closeTaskModal"
      @saved="onTaskSaved"
    />

    <TaskLinksModal
      v-if="linksTask"
      :task="linksTask"
      :all-tasks="tasks"
      :can-edit="canEdit"
      @close="linksTask = null"
      @updated="fetchTasks"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTasks } from '../composables/useTasks';
import { useProjectMembers } from '../composables/useProjectMembers';
import TaskColumn from '../components/TaskColumn.vue';
import TaskFormModal from '../components/TaskFormModal.vue';
import TaskLinksModal from '../components/TaskLinksModal.vue';
import type { Task, TaskStatus } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const {
  tasks,
  loading: tasksLoading,
  error: tasksError,
  fetchTasks,
  deleteTask,
  moveTask,
} = useTasks(projectId.value);

const {
  loading: loadingMembers,
  canEdit,
  fetchMembers,
} = useProjectMembers(projectId.value);

const showTaskModal = ref(false);
const editingTask = ref<Task | null>(null);
const defaultTaskStatus = ref<TaskStatus>('TODO');
const linksTask = ref<Task | null>(null);

const columns: { status: TaskStatus; title: string }[] = [
  { status: 'TODO', title: 'To Do' },
  { status: 'IN_PROGRESS', title: 'In Progress' },
  { status: 'DONE', title: 'Done' },
];

onMounted(() => {
  fetchMembers();
  fetchTasks();
});

function tasksByStatus(status: TaskStatus) {
  return tasks.value
    .filter((t) => t.status === status)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function openCreateTask(status: TaskStatus) {
  editingTask.value = null;
  defaultTaskStatus.value = status;
  showTaskModal.value = true;
}

function openEditTask(task: Task) {
  editingTask.value = task;
  defaultTaskStatus.value = task.status;
  showTaskModal.value = true;
}

function openLinksModal(task: Task) {
  linksTask.value = task;
}

function closeTaskModal() {
  showTaskModal.value = false;
  editingTask.value = null;
}

async function onTaskSaved() {
  closeTaskModal();
  await fetchTasks();
}

async function removeTask(task: Task) {
  if (!confirm(`Delete task "${task.title}"?`)) return;

  try {
    await deleteTask(task.id);
  } catch (e: any) {
    alert(e.message);
  }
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
.board-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.btn-primary {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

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
