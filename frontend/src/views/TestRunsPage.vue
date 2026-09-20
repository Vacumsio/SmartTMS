<template>
  <div>
    <h2>Test Runs</h2>
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else class="runs-list">
      <div v-if="testRuns.length === 0" class="empty">No test runs yet</div>
      <div
        v-for="run in testRuns"
        :key="run.id"
        class="run-card"
        @click="openRun(run)"
      >
        <div class="run-name">{{ run.name }}</div>
        <div class="run-meta">
          <span class="source-badge" :class="run.source.toLowerCase()">{{
            run.source
          }}</span>
          <span class="status-badge" :class="run.status.toLowerCase()">{{
            run.status
          }}</span>
          <span>{{ formatDate(run.createdAt) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../api/client';
import type { TestRun } from '../types';

const route = useRoute();
const router = useRouter();
const projectId = computed(() => route.params.projectId as string);

const testRuns = ref<TestRun[]>([]);
const loading = ref(false);
const error = ref('');

onMounted(() => {
  fetchRuns();
});

async function fetchRuns() {
  loading.value = true;
  try {
    testRuns.value = await api.get<TestRun[]>(
      `/projects/${projectId.value}/test-runs`,
    );
  } catch (e: any) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

function openRun(run: TestRun) {
  router.push({ name: 'TestRunDetails', params: { runId: run.id } });
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString();
}
</script>

<style scoped>
.runs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.run-card {
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
}

.run-card:hover {
  border-color: #007bff;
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
