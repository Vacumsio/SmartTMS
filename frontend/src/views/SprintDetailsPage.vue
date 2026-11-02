<template>
  <div>
    <div v-if="loading || tasksLoading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <template v-else-if="sprint">
      <div class="sprint-header">
        <div class="sprint-info">
          <h2>{{ sprint.name }}</h2>
          <span class="status-badge" :class="sprint.status.toLowerCase()">
            {{ sprint.status }}
          </span>
        </div>

        <button class="btn-back" @click="goBack">← Back to Sprints</button>
      </div>

      <div v-if="sprint.goal" class="sprint-goal">
        <strong>Goal:</strong> {{ sprint.goal }}
      </div>

      <div class="sprint-meta-row">
        <span v-if="sprint.startDate">
          Start: {{ formatDate(sprint.startDate) }}
        </span>
        <span v-if="sprint.endDate">
          End: {{ formatDate(sprint.endDate) }}
        </span>
      </div>

      <div class="sprint-stats">
        <div class="stat-card">
          <span class="stat-value">{{ sprintTasks.length }}</span>
          <span class="stat-label">Total Tasks</span>
        </div>
        <div class="stat-card done">
          <span class="stat-value">{{ doneCount }}</span>
          <span class="stat-label">Done</span>
        </div>
        <div class="stat-card in-progress">
          <span class="stat-value">{{ inProgressCount }}</span>
          <span class="stat-label">In Progress</span>
        </div>
        <div class="stat-card todo">
          <span class="stat-value">{{ todoCount }}</span>
          <span class="stat-label">To Do</span>
        </div>
      </div>

      <div class="sprint-board">
        <TaskColumn
          v-for="column in columns"
          :key="column.status"
          :title="column.title"
          :status="column.status"
          :tasks="tasksByStatus(column.status)"
          :can-edit="canEditSprint"
          :sprint-filter="sprint.id"
          :available-sprints="[]"
          @drop-task="handleDrop"
          @create-task="openCreateTask"
          @edit-task="openEditTask"
          @delete-task="removeTask"
          @links-task="openLinksModal"
          @add-to-sprint="() => {}"
          @remove-from-sprint="() => {}"
        />
      </div>
    </template>

    <TaskFormModal
      v-if="showTaskModal"
      :task="editingTask"
      :default-status="defaultTaskStatus"
      :default-sprint-id="sprintId"
      :all-tasks="tasks"
      @close="closeTaskModal"
      @saved="onTaskSaved"
    />

    <TaskLinksModal
      v-if="linksTask"
      :task="linksTask"
      :all-tasks="tasks"
      :can-edit="canEditSprint"
      @close="linksTask = null"
      @updated="fetchTasks"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSprints } from '../composables/useSprints';
import { useTasks } from '../composables/useTasks';
import { useProjectMembers } from '../composables/useProjectMembers';
import TaskColumn from '../components/TaskColumn.vue';
import TaskFormModal from '../components/TaskFormModal.vue';
import TaskLinksModal from '../components/TaskLinksModal.vue';
import type { Task, TaskStatus } from '../types';

const route = useRoute();
const router = useRouter();

const projectId = computed(() => route.params.projectId as string);
const sprintId = computed(() => route.params.sprintId as string);

const {
  currentSprint: sprint,
  loading,
  error,
  fetchSprint,
} = useSprints(projectId.value);

const {
  tasks,
  loading: tasksLoading,
  fetchTasks,
  deleteTask,
  moveTask,
} = useTasks(projectId.value);

const { canEdit } = useProjectMembers(projectId.value);

const showTaskModal = ref(false);
const editingTask = ref<Task | null>(null);
const defaultTaskStatus = ref<TaskStatus>('TODO');
const linksTask = ref<Task | null>(null);

const canEditSprint = computed(() => {
  if (!sprint.value) return false;
  return canEdit.value && sprint.value.status !== 'COMPLETED';
});

const sprintTasks = computed(() => {
  return tasks.value.filter((t) => t.sprintId === sprintId.value);
});

const doneCount = computed(
  () => sprintTasks.value.filter((t) => t.status === 'DONE').length,
);

const inProgressCount = computed(
  () => sprintTasks.value.filter((t) => t.status === 'IN_PROGRESS').length,
);

const todoCount = computed(
  () => sprintTasks.value.filter((t) => t.status === 'TODO').length,
);

const columns: { status: TaskStatus; title: string }[] = [
  { status: 'TODO', title: 'To Do' },
  { status: 'IN_PROGRESS', title: 'In Progress' },
  { status: 'DONE', title: 'Done' },
];

onMounted(async () => {
  await Promise.all([fetchSprint(sprintId.value), fetchTasks()]);
});

function tasksByStatus(status: TaskStatus) {
  return sprintTasks.value
    .filter((t) => t.status === status)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function goBack() {
  router.push({ name: 'Sprints', params: { projectId: projectId.value } });
}

function openCreateTask(status: TaskStatus) {
  if (!canEditSprint.value) return;
  editingTask.value = null;
  defaultTaskStatus.value = status;
  showTaskModal.value = true;
}

function openEditTask(task: Task) {
  if (!canEditSprint.value) return;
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
  if (!canEditSprint.value) return;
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
  if (!canEditSprint.value) return;

  try {
    await moveTask(taskId, newStatus, newSortOrder);
  } catch (e: any) {
    alert(`Failed to move task: ${e.message}`);
    await fetchTasks();
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString();
}
</script>

<style scoped>
.sprint-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.sprint-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sprint-info h2 {
  margin: 0;
}

.status-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 3px;
  text-transform: uppercase;
}

.status-badge.planned {
  background: #e9ecef;
  color: #666;
}

.status-badge.active {
  background: #e7ffe7;
  color: #28a745;
}

.status-badge.completed {
  background: #e7f1ff;
  color: #007bff;
}

.btn-back {
  padding: 6px 12px;
  background: #e9ecef;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-back:hover {
  background: #d0d0d0;
}

.sprint-goal {
  color: #666;
  margin-bottom: 12px;
}

.sprint-meta-row {
  display: flex;
  gap: 16px;
  color: #999;
  font-size: 14px;
  margin-bottom: 24px;
}

.sprint-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

.stat-card {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 8px;
  text-align: center;
}

.stat-card.done {
  background: #e7ffe7;
}

.stat-card.in-progress {
  background: #fff3cd;
}

.stat-card.todo {
  background: #e9ecef;
}

.stat-value {
  display: block;
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #666;
}

.sprint-board {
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
