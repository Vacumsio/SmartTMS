<template>
  <div>
    <div class="board-header">
      <h2>Kanban Board</h2>

      <div class="board-controls">
        <select v-model="sprintFilter" class="sprint-filter">
          <option value="backlog">Backlog</option>
          <option
            v-for="sprint in allSprints"
            :key="sprint.id"
            :value="sprint.id"
          >
            {{ sprint.name }}
            <template v-if="sprint.status === 'ACTIVE'">(Active)</template>
            <template v-else-if="sprint.status === 'COMPLETED'"
              >(Completed)</template
            >
          </option>
        </select>

        <button
          v-if="canEdit"
          class="btn-primary"
          @click="openCreateTask('TODO')"
        >
          Create Task
        </button>
      </div>
    </div>

    <div
      v-if="loadingMembers || tasksLoading || sprintsLoading"
      class="loading"
    >
      Loading...
    </div>

    <template v-else>
      <div v-if="tasksError" class="error">{{ tasksError }}</div>

      <div v-else class="board">
        <TaskColumn
          v-for="column in columns"
          :key="column.status"
          :title="column.title"
          :status="column.status"
          :tasks="tasksByStatus(column.status)"
          :can-edit="canEdit && !isViewingCompletedSprint"
          :sprint-filter="sprintFilter"
          :available-sprints="editableSprints"
          @drop-task="handleDrop"
          @create-task="openCreateTask"
          @edit-task="openEditTask"
          @delete-task="removeTask"
          @links-task="openLinksModal"
          @comments-task="openCommentsModal"
          @add-to-sprint="addTaskToSprint"
          @remove-from-sprint="removeTaskFromSprint"
        />
      </div>
    </template>

    <TaskFormModal
      v-if="showTaskModal"
      :task="editingTask"
      :default-status="defaultTaskStatus"
      :default-sprint-id="currentSprintFilter"
      :all-tasks="tasks"
      @close="closeTaskModal"
      @saved="onTaskSaved"
    />

    <TaskLinksModal
      v-if="linksTask"
      :task="linksTask"
      :all-tasks="tasks"
      :can-edit="canEdit && !isViewingCompletedSprint"
      @close="linksTask = null"
      @updated="fetchTasks"
    />

    <TaskCommentsModal
      v-if="commentsTask"
      :task="commentsTask"
      @close="commentsTask = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTasks } from '../composables/useTasks';
import { useSprints } from '../composables/useSprints';
import { useProjectMembers } from '../composables/useProjectMembers';
import TaskColumn from '../components/TaskColumn.vue';
import TaskFormModal from '../components/TaskFormModal.vue';
import TaskLinksModal from '../components/TaskLinksModal.vue';
import TaskCommentsModal from '../components/TaskCommentsModal.vue';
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
  addToSprint,
  removeFromSprint,
} = useTasks(projectId.value);

const {
  sprints,
  loading: sprintsLoading,
  fetchSprints,
} = useSprints(projectId.value);

const {
  loading: loadingMembers,
  canEdit,
  fetchMembers,
} = useProjectMembers(projectId.value);

const showTaskModal = ref(false);
const editingTask = ref<Task | null>(null);
const defaultTaskStatus = ref<TaskStatus>('TODO');
const linksTask = ref<Task | null>(null);
const commentsTask = ref<Task | null>(null);
const sprintFilter = ref<string>('backlog');

const allSprints = computed(() => sprints.value);

const editableSprints = computed(() => {
  return sprints.value.filter((s) => s.status !== 'COMPLETED');
});

const isViewingCompletedSprint = computed(() => {
  const sprint = sprints.value.find((s) => s.id === sprintFilter.value);
  return sprint?.status === 'COMPLETED';
});

const currentSprintFilter = computed(() => {
  if (sprintFilter.value === 'backlog') return null;
  if (isViewingCompletedSprint.value) return null;
  return sprintFilter.value;
});

const columns: { status: TaskStatus; title: string }[] = [
  { status: 'TODO', title: 'To Do' },
  { status: 'IN_PROGRESS', title: 'In Progress' },
  { status: 'DONE', title: 'Done' },
];

onMounted(() => {
  fetchMembers();
  fetchSprints();
  fetchTasks();
});

function tasksByStatus(status: TaskStatus) {
  return tasks.value
    .filter((t) => {
      if (t.status !== status) return false;

      if (sprintFilter.value === 'backlog') {
        return t.sprintId === null;
      }

      return t.sprintId === sprintFilter.value;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function openCreateTask(status: TaskStatus) {
  if (isViewingCompletedSprint.value) return;
  editingTask.value = null;
  defaultTaskStatus.value = status;
  showTaskModal.value = true;
}

function openEditTask(task: Task) {
  if (isViewingCompletedSprint.value) return;
  editingTask.value = task;
  defaultTaskStatus.value = task.status;
  showTaskModal.value = true;
}

function openLinksModal(task: Task) {
  linksTask.value = task;
}

function openCommentsModal(task: Task) {
  commentsTask.value = task;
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
  if (isViewingCompletedSprint.value) return;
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
  if (isViewingCompletedSprint.value) return;

  try {
    await moveTask(taskId, newStatus, newSortOrder);
  } catch (e: any) {
    alert(`Failed to move task: ${e.message}`);
    await fetchTasks();
  }
}

async function addTaskToSprint(taskId: string, sprintId: string) {
  try {
    await addToSprint(taskId, sprintId);
  } catch (e: any) {
    alert(e.message);
  }
}

async function removeTaskFromSprint(taskId: string) {
  try {
    await removeFromSprint(taskId);
  } catch (e: any) {
    alert(e.message);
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

.board-controls {
  display: flex;
  gap: 12px;
  align-items: center;
}

.sprint-filter {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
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
