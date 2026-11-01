<template>
  <div>
    <div class="runs-header">
      <h2>Test Runs</h2>
      <button class="btn-primary" @click="showCreateModal = true">
        Create Manual Run
      </button>
    </div>

    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else class="runs-list">
      <div v-if="testRuns.length === 0" class="empty">No test runs yet.</div>

      <div v-for="run in testRuns" :key="run.id" class="run-card">
        <div class="run-main" @click="openRun(run)">
          <div class="run-name">{{ run.name }}</div>
          <div class="run-meta">
            <span class="source-badge" :class="run.source.toLowerCase()">
              {{ run.source }}
            </span>
            <span class="status-badge" :class="run.status.toLowerCase()">
              {{ run.status }}
            </span>
            <span>{{ formatDate(run.createdAt) }}</span>
          </div>
        </div>

        <button class="delete-btn" @click.stop="removeRun(run)">Delete</button>
      </div>
    </div>

    <CreateTestRunModal
      v-if="showCreateModal"
      @close="showCreateModal = false"
      @created="onRunCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useTestRuns } from '../composables/useTestRuns';
import CreateTestRunModal from '../components/test-runs/CreateTestRunModal.vue';
import type { TestRun, TestRunWithDetails } from '../types';

const route = useRoute();
const router = useRouter();

const projectId = computed(() => route.params.projectId as string);

const { testRuns, loading, error, fetchRuns, deleteRun } = useTestRuns(
  projectId.value,
);

const showCreateModal = ref(false);

onMounted(() => {
  fetchRuns();
});

function openRun(run: TestRun) {
  router.push({
    name: 'TestRunDetails',
    params: {
      projectId: projectId.value,
      runId: run.id,
    },
  });
}

async function onRunCreated(run: TestRunWithDetails) {
  showCreateModal.value = false;
  await fetchRuns();
  openRun(run);
}

async function removeRun(run: TestRun) {
  if (!confirm(`Delete test run "${run.name}"?`)) return;

  try {
    await deleteRun(run.id);
  } catch (e: any) {
    alert(e.message);
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString();
}
</script>

<style scoped>
.runs-header {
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

.runs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.run-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: #fff;
}

.run-card:hover {
  border-color: #007bff;
}

.run-main {
  cursor: pointer;
  flex: 1;
}

.run-name {
  font-weight: 500;
  margin-bottom: 4px;
}

.run-meta {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: #666;
}

.source-badge,
.status-badge {
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  text-transform: uppercase;
}

.source-badge.manual {
  background: #e7f1ff;
  color: #007bff;
}

.source-badge.ci {
  background: #e7ffe7;
  color: #28a745;
}

.status-badge.completed {
  background: #e7ffe7;
  color: #28a745;
}

.status-badge.running {
  background: #fff3cd;
  color: #856404;
}

.status-badge.failed {
  background: #ffe7e7;
  color: #dc3545;
}

.status-badge.created {
  background: #e9ecef;
  color: #666;
}

.delete-btn {
  background: none;
  border: none;
  color: #dc3545;
  cursor: pointer;
}

.empty {
  color: #999;
  text-align: center;
  padding: 20px;
}

.loading {
  color: #666;
}

.error {
  color: #dc3545;
}
</style>
