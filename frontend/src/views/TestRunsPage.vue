<template>
  <div>
    <h2>Test Runs</h2>
    <p>Project ID: {{ projectId }}</p>
    <p>Test Runs list will be implemented in MVP-13.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
</script>
