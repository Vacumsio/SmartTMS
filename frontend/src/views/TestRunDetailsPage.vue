<template>
  <div>
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <template v-else-if="run">
      <div class="run-header">
        <h2>{{ run.name }}</h2>
        <div class="run-meta">
          <span class="source-badge" :class="run.source.toLowerCase()">{{
            run.source
          }}</span>
          <span class="status-badge" :class="run.status.toLowerCase()">{{
            run.status
          }}</span>
        </div>
      </div>

      <div class="summary-cards">
        <div class="summary-card">
          <span class="count">{{ run.counts.total }}</span> Total
        </div>
        <div class="summary-card passed">
          <span class="count">{{ run.counts.passed }}</span> Passed
        </div>
        <div class="summary-card failed">
          <span class="count">{{ run.counts.failed }}</span> Failed
        </div>
        <div class="summary-card blocked">
          <span class="count">{{ run.counts.blocked }}</span> Blocked
        </div>
        <div class="summary-card skipped">
          <span class="count">{{ run.counts.skipped }}</span> Skipped
        </div>
        <div class="summary-card retest">
          <span class="count">{{ run.counts.retest }}</span> Retest
        </div>
      </div>

      <table class="items-table">
        <thead>
          <tr>
            <th>Test Case</th>
            <th>External ID</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in run.items" :key="item.id">
            <td>{{ item.testCase?.title || 'Unknown' }}</td>
            <td class="external-id">
              {{ item.testCase?.externalId || item.externalTestId || '—' }}
            </td>
            <td>
              <span class="result-badge" :class="item.status.toLowerCase()">
                {{ item.status }}
              </span>
            </td>
            <td>{{ item.durationMs ? `${item.durationMs} ms` : '—' }}</td>
            <td class="error-cell">{{ item.errorMessage || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api/client';
import type { TestRunWithDetails } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
const runId = computed(() => route.params.runId as string);

const run = ref<TestRunWithDetails | null>(null);
const loading = ref(false);
const error = ref('');

onMounted(() => {
  fetchRun();
});

async function fetchRun() {
  loading.value = true;
  try {
    run.value = await api.get<TestRunWithDetails>(
      `/projects/${projectId.value}/test-runs/${runId.value}`,
    );
  } catch (e: any) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.run-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.run-meta {
  display: flex;
  gap: 8px;
}

.summary-cards {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

.summary-card {
  background: #f8f9fa;
  padding: 12px;
  border-radius: 6px;
  text-align: center;
}

.summary-card .count {
  display: block;
  font-size: 24px;
  font-weight: 700;
}

.summary-card.passed {
  background: #e7ffe7;
}

.summary-card.failed {
  background: #ffe7e7;
}

.summary-card.blocked {
  background: #fff3cd;
}

.summary-card.skipped {
  background: #e9ecef;
}

.summary-card.retest {
  background: #e7f1ff;
}

.items-table {
  width: 100%;
  border-collapse: collapse;
}

.items-table th,
.items-table td {
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  text-align: left;
}

.items-table th {
  background: #f8f9fa;
}

.external-id {
  font-family: monospace;
  font-size: 12px;
}

.result-badge {
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  text-transform: uppercase;
}

.result-badge.passed {
  background: #e7ffe7;
  color: #28a745;
}

.result-badge.failed {
  background: #ffe7e7;
  color: #dc3545;
}

.result-badge.blocked {
  background: #fff3cd;
  color: #856404;
}

.result-badge.skipped {
  background: #e9ecef;
  color: #666;
}

.result-badge.retest {
  background: #e7f1ff;
  color: #007bff;
}

.error-cell {
  color: #dc3545;
  font-size: 12px;
}

.loading {
  color: #666;
}

.error {
  color: #dc3545;
}
</style>
