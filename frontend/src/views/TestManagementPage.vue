<template>
  <div>
    <h2>Test Management</h2>
    <p>Project ID: {{ projectId }}</p>
    <p>Test Suites & Cases will be implemented in MVP-13.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
</script>
