<template>
  <div>
    <h2>Kanban Board</h2>
    <p>Project ID: {{ projectId }}</p>
    <p>Kanban board will be implemented in MVP-12.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
</script>
