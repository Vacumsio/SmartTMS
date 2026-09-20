<template>
  <div>
    <h2>Test Run Details</h2>
    <p>Project ID: {{ projectId }}</p>
    <p>Run ID: {{ runId }}</p>
    <p>Test Run details will be implemented in MVP-13.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
const runId = computed(() => route.params.runId as string);
</script>
