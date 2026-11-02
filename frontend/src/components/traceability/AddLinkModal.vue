<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>Add Traceability Link</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Task *</label>
          <select v-model="form.taskId" required>
            <option value="" disabled>Select task</option>
            <option v-for="task in tasks" :key="task.id" :value="task.id">
              [{{ task.taskType }}] {{ task.title }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>Test Case *</label>
          <select v-model="form.testCaseId" required>
            <option value="" disabled>Select test case</option>
            <option v-for="tc in testCases" :key="tc.id" :value="tc.id">
              {{ tc.title }}
              <template v-if="tc.externalId">({{ tc.externalId }})</template>
            </option>
          </select>
        </div>

        <div v-if="error" class="error">{{ error }}</div>

        <div class="modal-actions">
          <button type="button" @click="$emit('close')">Cancel</button>
          <button
            type="submit"
            :disabled="loading || !form.taskId || !form.testCaseId"
          >
            {{ loading ? 'Saving...' : 'Save' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTraceability } from '../../composables/useTraceability';
import { api } from '../../api/client';
import type { Task, TestCase } from '../../types';

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { createLink } = useTraceability(projectId.value);

const tasks = ref<Task[]>([]);
const testCases = ref<TestCase[]>([]);

const form = reactive({
  taskId: '',
  testCaseId: '',
});

const loading = ref(false);
const error = ref('');

onMounted(async () => {
  tasks.value = await api.get<Task[]>(`/projects/${projectId.value}/tasks`);
  testCases.value = await api.get<TestCase[]>(
    `/projects/${projectId.value}/test-cases`,
  );
});

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    await createLink(form.taskId, form.testCaseId);
    emit('saved');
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
  width: 520px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 500;
}

.form-group select {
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
