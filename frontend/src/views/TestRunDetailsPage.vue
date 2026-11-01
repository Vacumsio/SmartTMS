<template>
  <div>
    <div v-if="loading && !run" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <template v-else-if="run">
      <div class="run-header">
        <div>
          <h2>{{ run.name }}</h2>
          <div class="run-meta">
            <span class="source-badge" :class="run.source.toLowerCase()">
              {{ run.source }}
            </span>
            <span class="status-badge" :class="run.status.toLowerCase()">
              {{ run.status }}
            </span>
          </div>
        </div>

        <button
          v-if="run.status !== 'COMPLETED'"
          class="btn-primary"
          @click="completeRun"
        >
          Complete Run
        </button>
      </div>

      <div class="summary-cards">
        <div class="summary-card">
          <span class="count">{{ run.counts.total }}</span>
          Total
        </div>
        <div class="summary-card passed">
          <span class="count">{{ run.counts.passed }}</span>
          Passed
        </div>
        <div class="summary-card failed">
          <span class="count">{{ run.counts.failed }}</span>
          Failed
        </div>
        <div class="summary-card blocked">
          <span class="count">{{ run.counts.blocked }}</span>
          Blocked
        </div>
        <div class="summary-card skipped">
          <span class="count">{{ run.counts.skipped }}</span>
          Skipped
        </div>
        <div class="summary-card retest">
          <span class="count">{{ run.counts.retest }}</span>
          Retest
        </div>
      </div>

      <div class="result-form">
        <h3>Add / Update Result</h3>

        <form @submit.prevent="submitResult">
          <div class="result-grid">
            <div class="form-group">
              <label>Test Case *</label>
              <select v-model="resultForm.testCaseId" required>
                <option value="" disabled>Select test case</option>
                <option
                  v-for="testCase in testCases"
                  :key="testCase.id"
                  :value="testCase.id"
                >
                  {{ testCase.title }}
                  <template v-if="testCase.externalId">
                    ({{ testCase.externalId }})
                  </template>
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>Status *</label>
              <select v-model="resultForm.status" required>
                <option value="PASSED">Passed</option>
                <option value="FAILED">Failed</option>
                <option value="BLOCKED">Blocked</option>
                <option value="SKIPPED">Skipped</option>
                <option value="RETEST">Retest</option>
              </select>
            </div>

            <div class="form-group">
              <label>Duration, ms</label>
              <input
                v-model.number="resultForm.durationMs"
                type="number"
                min="0"
                placeholder="150"
              />
            </div>
          </div>

          <div class="form-group">
            <label>Error message</label>
            <textarea
              v-model="resultForm.errorMessage"
              rows="2"
              placeholder="Optional error details"
            ></textarea>
          </div>

          <div v-if="resultError" class="error">{{ resultError }}</div>

          <button type="submit" :disabled="savingResult">
            {{ savingResult ? 'Saving...' : 'Save Result' }}
          </button>
        </form>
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
          <tr v-if="run.items.length === 0">
            <td colspan="5" class="empty">No results yet.</td>
          </tr>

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
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTestRuns } from '../composables/useTestRuns';
import { useTestCases } from '../composables/useTestCases';
import type { TestResultStatus } from '../types';

const route = useRoute();

const projectId = computed(() => route.params.projectId as string);
const runId = computed(() => route.params.runId as string);

const {
  currentRun: run,
  loading,
  error,
  fetchRun,
  updateRun,
  addResult,
} = useTestRuns(projectId.value);

const { testCases, fetchTestCases } = useTestCases(projectId.value);

const resultForm = reactive({
  testCaseId: '',
  status: 'PASSED' as TestResultStatus,
  durationMs: '' as number | '',
  errorMessage: '',
});

const savingResult = ref(false);
const resultError = ref('');

onMounted(async () => {
  await Promise.all([fetchRun(runId.value), fetchTestCases()]);
});

async function submitResult() {
  savingResult.value = true;
  resultError.value = '';

  try {
    await addResult(runId.value, {
      testCaseId: resultForm.testCaseId,
      status: resultForm.status,
      durationMs:
        resultForm.durationMs === ''
          ? undefined
          : Number(resultForm.durationMs),
      errorMessage: resultForm.errorMessage || undefined,
    });

    resultForm.testCaseId = '';
    resultForm.status = 'PASSED';
    resultForm.durationMs = '';
    resultForm.errorMessage = '';
  } catch (e: any) {
    resultError.value = e.message;
  } finally {
    savingResult.value = false;
  }
}

async function completeRun() {
  if (!confirm('Mark this test run as completed?')) return;

  try {
    await updateRun(runId.value, {
      status: 'COMPLETED',
      finishedAt: new Date().toISOString(),
    });

    await fetchRun(runId.value);
  } catch (e: any) {
    alert(e.message);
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

.btn-primary {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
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

.result-form {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
}

.result-form h3 {
  margin-top: 0;
}

.result-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 12px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 500;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.items-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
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

.source-badge,
.status-badge,
.result-badge {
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

.status-badge.completed,
.result-badge.passed {
  background: #e7ffe7;
  color: #28a745;
}

.status-badge.running {
  background: #fff3cd;
  color: #856404;
}

.status-badge.failed,
.result-badge.failed {
  background: #ffe7e7;
  color: #dc3545;
}

.status-badge.created {
  background: #e9ecef;
  color: #666;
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

.external-id {
  font-family: monospace;
  font-size: 12px;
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

.empty {
  color: #999;
  text-align: center;
}
</style>
