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

      <!-- Для завершённых спринтов показываем список выполненных задач -->
      <template v-if="sprint.status === 'COMPLETED'">
        <div class="completed-info">
          <div class="completed-note">
            <strong>Note:</strong> Unfinished tasks were moved to the backlog.
            Only completed tasks remain in sprint history.
          </div>

          <div v-if="doneTasks.length === 0" class="empty-done">
            No tasks were completed in this sprint.
          </div>

          <div v-else class="done-tasks-list">
            <h3>Completed Tasks ({{ doneTasks.length }})</h3>

            <div
              v-for="task in doneTasks"
              :key="task.id"
              class="done-task-item"
            >
              <div class="done-task-info">
                <span class="type-badge" :class="task.taskType.toLowerCase()">
                  {{ task.taskType }}
                </span>
                <span class="done-task-title">{{ task.title }}</span>
              </div>

              <div class="done-task-meta">
                <span
                  class="priority-badge"
                  :class="task.priority.toLowerCase()"
                >
                  {{ task.priority }}
                </span>
                <button class="btn-link" @click="openTaskModal(task)">
                  View
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Для активных и запланированных спринтов показываем доску -->
      <template v-else>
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
    </template>

    <TaskFormModal
      v-if="showTaskModal"
      :task="viewingTask"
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
const viewingTask = ref<Task | null>(null);
const defaultTaskStatus = ref<TaskStatus>('TODO');
const linksTask = ref<Task | null>(null);

const canEditSprint = computed(() => {
  if (!sprint.value) return false;
  return canEdit.value && sprint.value.status !== 'COMPLETED';
});

const sprintTasks = computed(() => {
  return tasks.value.filter((t) => t.sprintId === sprintId.value);
});

const doneTasks = computed(() => {
  return sprintTasks.value
    .filter((t) => t.status === 'DONE')
    .sort((a, b) => a.sortOrder - b.sortOrder);
});

const doneCount = computed(() => doneTasks.value.length);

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
  viewingTask.value = null;
  defaultTaskStatus.value = status;
  showTaskModal.value = true;
}

function openEditTask(task: Task) {
  if (!canEditSprint.value) return;
  viewingTask.value = task;
  defaultTaskStatus.value = task.status;
  showTaskModal.value = true;
}

function openTaskModal(task: Task) {
  viewingTask.value = task;
  defaultTaskStatus.value = task.status;
  showTaskModal.value = true;
}

function openLinksModal(task: Task) {
  linksTask.value = task;
}

function closeTaskModal() {
  showTaskModal.value = false;
  viewingTask.value = null;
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

.completed-info {
  margin-top: 24px;
}

.completed-note {
  background: #e7f1ff;
  border: 1px solid #b3d4fc;
  border-radius: 6px;
  padding: 12px 16px;
  color: #004085;
  font-size: 14px;
  margin-bottom: 24px;
}

.done-tasks-list h3 {
  margin-bottom: 12px;
}

.done-task-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  margin-bottom: 8px;
}

.done-task-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.done-task-title {
  font-weight: 500;
}

.done-task-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.type-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
  font-weight: 600;
}

.type-badge.epic {
  background: #e8d5f5;
  color: #7b2cbf;
}

.type-badge.story {
  background: #d5e8f5;
  color: #1d6fa5;
}

.type-badge.task {
  background: #e8f5d5;
  color: #4a7c1d;
}

.type-badge.subtask {
  background: #f5f5f5;
  color: #666;
}

.priority-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  background: #eee;
}

.priority-low {
  background: #e9ecef;
  color: #8b8b8b;
}

.priority-medium {
  background: #fff3cd;
  color: #ffa500;
}

.priority-high {
  background: #ffe7e7;
  color: #ff6b6b;
}

.priority-critical {
  background: #ffe7e7;
  color: #ff0000;
}

.btn-link {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  font-size: 13px;
}

.empty-done {
  color: #999;
  text-align: center;
  padding: 40px;
  font-size: 14px;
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
