<template>
  <div>
    <div
      class="suite-node"
      :class="{ selected: suite.id === selectedSuiteId }"
      :style="{ paddingLeft: `${depth * 16 + 8}px` }"
      @click="$emit('select', suite.id)"
    >
      <span class="suite-name">{{ suite.name }}</span>
      <button class="delete-btn" @click.stop="$emit('delete', suite)">×</button>
    </div>
    <template v-if="suite.children && suite.children.length > 0">
      <SuiteTreeNode
        v-for="child in suite.children"
        :key="child.id"
        :suite="child"
        :selected-suite-id="selectedSuiteId"
        :depth="depth + 1"
        @select="$emit('select', $event)"
        @delete="$emit('delete', $event)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import type { TestSuite } from '../../types';

defineProps<{
  suite: TestSuite;
  selectedSuiteId: string | null;
  depth: number;
}>();

defineEmits<{
  (e: 'select', suiteId: string): void;
  (e: 'delete', suite: TestSuite): void;
}>();
</script>

<style scoped>
.suite-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.suite-node:hover {
  background: #f5f5f5;
}

.suite-node.selected {
  background: #e7f1ff;
}

.suite-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.delete-btn {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 16px;
  padding: 0 4px;
  visibility: hidden;
}

.suite-node:hover .delete-btn {
  visibility: visible;
}

.delete-btn:hover {
  color: #dc3545;
}
</style>
