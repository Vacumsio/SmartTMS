<template>
  <div>
    <div class="sprints-header">
      <h2>Sprints</h2>
      <button v-if="canEdit" class="btn-primary" @click="openCreateModal">
        Create Sprint
      </button>
    </div>

    <LoadingState v-if="loading || loadingMembers">Loading...</LoadingState>
    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else class="sprints-list">
      <div v-if="sprints.length === 0" class="empty">
        No sprints yet. Create your first sprint!
      </div>

      <div
        v-for="sprint in sprints"
        :key="sprint.id"
        class="sprint-card"
        :class="sprint.status.toLowerCase()"
      >
        <div class="sprint-info" @click="viewSprint(sprint)">
          <div class="sprint-name">
            {{ sprint.name }}
            <span class="status-badge" :class="sprint.status.toLowerCase()">
              {{ sprint.status }}
            </span>
          </div>

          <div v-if="sprint.goal" class="sprint-goal">{{ sprint.goal }}</div>

          <div class="sprint-meta">
            <span v-if="sprint.startDate">
              Start: {{ formatDate(sprint.startDate) }}
            </span>
            <span v-if="sprint.endDate">
              End: {{ formatDate(sprint.endDate) }}
            </span>
            <span>{{ sprint._count?.tasks || 0 }} tasks</span>
          </div>
        </div>

        <div class="sprint-actions">
          <button class="btn-link" @click.stop="viewSprint(sprint)">
            View
          </button>

          <button
            v-if="canEdit && sprint.status === 'PLANNED'"
            class="btn-success"
            @click="start(sprint)"
          >
            Start
          </button>

          <button
            v-if="canEdit && sprint.status === 'ACTIVE'"
            class="btn-warning"
            @click="complete(sprint)"
          >
            Complete
          </button>

          <button
            v-if="canEdit && sprint.status === 'PLANNED'"
            class="btn-link"
            @click="openEditModal(sprint)"
          >
            Edit
          </button>

          <button
            v-if="canEdit && sprint.status === 'PLANNED'"
            class="btn-link danger"
            @click="remove(sprint)"
          >
            Delete
          </button>
        </div>
      </div>
    </div>

    <SprintFormModal
      v-if="showFormModal"
      :sprint="editingSprint"
      @close="closeFormModal"
      @saved="onFormSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSprints } from '../composables/useSprints';
import { useProjectMembers } from '../composables/useProjectMembers';
import SprintFormModal from '../components/SprintFormModal.vue';
import type { Sprint } from '../types';

const route = useRoute();
const router = useRouter();
const projectId = computed(() => route.params.projectId as string);

const {
  sprints,
  loading,
  error,
  fetchSprints,
  deleteSprint,
  startSprint,
  completeSprint,
} = useSprints(projectId.value);

const {
  loading: loadingMembers,
  canEdit,
  fetchMembers,
} = useProjectMembers(projectId.value);

const showFormModal = ref(false);
const editingSprint = ref<Sprint | null>(null);

onMounted(async () => {
  await Promise.all([fetchMembers(), fetchSprints()]);
});

function viewSprint(sprint: Sprint) {
  router.push({
    name: 'SprintDetails',
    params: {
      projectId: projectId.value,
      sprintId: sprint.id,
    },
  });
}

function openCreateModal() {
  editingSprint.value = null;
  showFormModal.value = true;
}

function openEditModal(sprint: Sprint) {
  editingSprint.value = sprint;
  showFormModal.value = true;
}

function closeFormModal() {
  showFormModal.value = false;
  editingSprint.value = null;
}

async function onFormSaved() {
  closeFormModal();
  await fetchSprints();
}

async function start(sprint: Sprint) {
  if (
    !confirm(
      `Start sprint "${sprint.name}"? Only one sprint can be active at a time.`,
    )
  ) {
    return;
  }

  try {
    await startSprint(sprint.id);
  } catch (e: any) {
    console.error('Start sprint failed', e);
  }
}

async function complete(sprint: Sprint) {
  if (
    !confirm(
      `Complete sprint "${sprint.name}"? Unfinished tasks will be moved to backlog. Completed tasks will remain in sprint history.`,
    )
  ) {
    return;
  }

  try {
    await completeSprint(sprint.id, true);
  } catch (e: any) {
    console.error('Complete sprint failed', e);
  }
}

async function remove(sprint: Sprint) {
  if (!confirm(`Delete sprint "${sprint.name}"?`)) return;

  try {
    await deleteSprint(sprint.id);
  } catch (e: any) {
    console.error('Delete sprint failed', e);
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString();
}
</script>

<style scoped>
.sprints-header {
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

.btn-success {
  padding: 6px 12px;
  background: #28a745;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-warning {
  padding: 6px 12px;
  background: #ffc107;
  color: #333;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-link {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
}

.btn-link.danger {
  color: #dc3545;
}

.sprints-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sprint-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fff;
}

.sprint-card.active {
  border-color: #28a745;
  border-width: 2px;
}

.sprint-card.completed {
  opacity: 0.8;
}

.sprint-info {
  cursor: pointer;
  flex: 1;
}

.sprint-info:hover .sprint-name {
  color: #007bff;
}

.sprint-name {
  font-weight: 600;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: color 0.2s;
}

.sprint-goal {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
}

.sprint-meta {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #999;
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

.sprint-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.empty {
  color: #999;
  text-align: center;
  padding: 40px;
}


.error {
  color: #dc3545;
}
</style>
