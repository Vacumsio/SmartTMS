<template>
  <div>
    <div class="audit-header">
      <h2>Audit Log</h2>
    </div>

    <div class="filters-section">
      <div class="filters-row">
        <select v-model="filters.entityType" @change="applyFilters">
          <option value="">All Entities</option>
          <option
            v-for="type in entityTypes"
            :key="type.value"
            :value="type.value"
          >
            {{ type.label }}
          </option>
        </select>

        <select v-model="filters.action" @change="applyFilters">
          <option value="">All Actions</option>
          <option value="create">Created</option>
          <option value="update">Updated</option>
          <option value="delete">Deleted</option>
        </select>

        <button class="btn-reset" @click="resetFilters">Reset Filters</button>
      </div>

      <div class="filters-info">
        Showing {{ logs.length }} of {{ total }} entries
      </div>
    </div>

    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else class="audit-content">
      <div v-if="logs.length === 0" class="empty">No audit logs found.</div>

      <div v-else class="logs-list">
        <div v-for="log in logs" :key="log.id" class="log-item">
          <div class="log-header">
            <div class="log-main">
              <span class="log-user">{{ log.user?.name || 'Unknown' }}</span>
              <span
                class="log-action"
                :style="{ color: getActionColor(log.action) }"
              >
                {{ formatAction(log.action) }}
              </span>
              <span class="log-entity">{{
                formatEntityType(log.entityType)
              }}</span>
            </div>
            <div class="log-time">
              {{ formatDateTime(log.createdAt) }}
            </div>
          </div>

          <div
            v-if="log.changes && Object.keys(log.changes).length > 0"
            class="log-changes"
          >
            <div
              v-for="(change, field) in log.changes"
              :key="field"
              class="change-item"
            >
              <span class="change-field"
                >{{ formatFieldName(String(field)) }}:</span
              >
              <span class="change-value old">{{
                formatFieldValue(String(field), change.old)
              }}</span>
              <span class="change-arrow">→</span>
              <span class="change-value new">{{
                formatFieldValue(String(field), change.new)
              }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="total > pageSize" class="pagination">
        <button
          :disabled="currentPage === 1"
          @click="goToPage(currentPage - 1)"
        >
          Previous
        </button>
        <span class="page-info">
          Page {{ currentPage }} of {{ totalPages }}
        </span>
        <button
          :disabled="currentPage === totalPages"
          @click="goToPage(currentPage + 1)"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAuditLogs } from '../composables/useAuditLogs';
import {
  formatEntityType,
  formatAction,
  formatFieldName,
  formatFieldValue,
  getActionColor,
} from '../utils/audit';
import type { AuditEntityType, AuditAction } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { logs, total, loading, error, fetchLogs } = useAuditLogs(
  projectId.value,
);

const pageSize = 50;
const currentPage = ref(1);

const filters = reactive<{
  entityType: AuditEntityType | '';
  action: AuditAction | '';
}>({
  entityType: '',
  action: '',
});

const entityTypes = [
  { value: 'task', label: 'Task' },
  { value: 'sprint', label: 'Sprint' },
  { value: 'project', label: 'Project' },
  { value: 'test_case', label: 'Test Case' },
  { value: 'test_suite', label: 'Test Suite' },
  { value: 'test_run', label: 'Test Run' },
  { value: 'tag', label: 'Tag' },
  { value: 'comment', label: 'Comment' },
  { value: 'attachment', label: 'Attachment' },
  { value: 'time_entry', label: 'Time Entry' },
  { value: 'requirement_link', label: 'Requirement Link' },
  { value: 'task_link', label: 'Task Link' },
  { value: 'project_member', label: 'Project Member' },
];

const totalPages = computed(() => Math.ceil(total.value / pageSize));

onMounted(() => {
  applyFilters();
});

function applyFilters() {
  currentPage.value = 1;
  loadLogs();
}

function resetFilters() {
  filters.entityType = '';
  filters.action = '';
  applyFilters();
}

function goToPage(page: number) {
  currentPage.value = page;
  loadLogs();
}

function loadLogs() {
  const offset = (currentPage.value - 1) * pageSize;

  fetchLogs({
    entityType: filters.entityType || undefined,
    action: filters.action || undefined,
    limit: pageSize,
    offset,
  });
}

function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}
</script>

<style scoped>
.audit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.filters-section {
  margin-bottom: 24px;
}

.filters-row {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}

.filters-row select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  min-width: 180px;
}

.btn-reset {
  padding: 8px 16px;
  background: #e9ecef;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-reset:hover {
  background: #dee2e6;
}

.filters-info {
  color: #666;
  font-size: 13px;
}

.logs-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.log-item {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 16px;
}

.log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.log-main {
  display: flex;
  align-items: center;
  gap: 8px;
}

.log-user {
  font-weight: 600;
}

.log-action {
  font-weight: 600;
}

.log-entity {
  color: #666;
}

.log-time {
  color: #999;
  font-size: 13px;
}

.log-changes {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.change-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.change-field {
  font-weight: 500;
  min-width: 120px;
}

.change-value {
  padding: 4px 8px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 13px;
}

.change-value.old {
  background: #ffe7e7;
  color: #dc3545;
}

.change-value.new {
  background: #e7ffe7;
  color: #28a745;
}

.change-arrow {
  color: #999;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
}

.pagination button {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.page-info {
  color: #666;
}

.empty {
  color: #999;
  text-align: center;
  padding: 40px;
}

.loading {
  color: #666;
  text-align: center;
  padding: 20px;
}

.error {
  color: #dc3545;
  text-align: center;
  padding: 20px;
}
</style>
