<template>
  <div class="suite-tree">
    <SuiteTreeNode
      v-for="suite in suites"
      :key="suite.id"
      :suite="suite"
      :selected-suite-id="selectedSuiteId"
      :depth="0"
      @select="$emit('select', $event)"
      @delete="$emit('delete', $event)"
    />
    <div v-if="suites.length === 0" class="empty">No suites yet</div>
  </div>
</template>

<script setup lang="ts">
import type { TestSuite } from '../../types';
import SuiteTreeNode from './SuiteTreeNode.vue';

defineProps<{
  suites: TestSuite[];
  selectedSuiteId: string | null;
}>();

defineEmits<{
  (e: 'select', suiteId: string): void;
  (e: 'delete', suite: TestSuite): void;
}>();
</script>

<style scoped>
.suite-tree {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.empty {
  color: #999;
  font-size: 13px;
  padding: 8px;
}
</style>
