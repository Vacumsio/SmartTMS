<template>
  <div>
    <h2>CI Integrations</h2>
    <p>Project ID: {{ projectId }}</p>
    <p>CI Integrations will be implemented in MVP-14.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
</script>
