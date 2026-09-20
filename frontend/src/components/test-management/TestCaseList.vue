<template>
  <div class="test-case-list">
    <div v-if="testCases.length === 0" class="empty">No test cases</div>
    <div
      v-for="testCase in testCases"
      :key="testCase.id"
      class="test-case-item"
    >
      <div class="case-info">
        <div class="case-title">{{ testCase.title }}</div>
        <div class="case-meta">
          <span v-if="testCase.externalId" class="external-id">{{
            testCase.externalId
          }}</span>
          <span v-if="testCase.priority" class="priority">{{
            testCase.priority
          }}</span>
          <span class="steps-count">{{ testCase.steps.length }} steps</span>
        </div>
      </div>
      <div class="case-actions">
        <button class="btn-link" @click="$emit('edit', testCase)">Edit</button>
        <button class="btn-link danger" @click="$emit('delete', testCase)">
          Delete
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TestCase } from '../../types';

defineProps<{ testCases: TestCase[] }>();

defineEmits<{
  (e: 'edit', testCase: TestCase): void;
  (e: 'delete', testCase: TestCase): void;
}>();
</script>

<style scoped>
.test-case-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty {
  color: #999;
  text-align: center;
  padding: 20px;
}

.test-case-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
}

.case-title {
  font-weight: 500;
  margin-bottom: 4px;
}

.case-meta {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: #666;
}

.external-id {
  font-family: monospace;
  background: #f0f0f0;
  padding: 1px 4px;
  border-radius: 3px;
}

.priority {
  text-transform: uppercase;
}

.case-actions {
  display: flex;
  gap: 8px;
}

.btn-link {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  padding: 0;
}

.btn-link.danger {
  color: #dc3545;
}
</style>
