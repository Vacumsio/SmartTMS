<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>Create Manual Test Run</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Name *</label>
          <input
            v-model="form.name"
            required
            placeholder="Manual Regression Run"
          />
        </div>

        <div v-if="error" class="error">{{ error }}</div>

        <div class="modal-actions">
          <button type="button" @click="$emit('close')">Cancel</button>
          <button type="submit" :disabled="loading">
            {{ loading ? 'Creating...' : 'Create' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTestRuns } from '../../composables/useTestRuns';
import type { TestRunWithDetails } from '../../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'created', run: TestRunWithDetails): void;
}>();

const { createRun } = useTestRuns(projectId.value);

const form = reactive({
  name: '',
});

const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    const run = await createRun({ name: form.name });
    emit('created', run);
  } catch (e: any) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  width: 440px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.error {
  color: #dc3545;
  margin-bottom: 12px;
}
</style>
