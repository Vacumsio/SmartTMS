<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>Create Test Suite</h3>
      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Name *</label>
          <input v-model="form.name" required />
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea v-model="form.description" rows="2"></textarea>
        </div>
        <div class="form-group">
          <label>Parent Suite</label>
          <select v-model="form.parentId">
            <option value="">None (root)</option>
            <option
              v-for="suite in flatSuites"
              :key="suite.id"
              :value="suite.id"
            >
              {{ suite.name }}
            </option>
          </select>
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
import { ref, reactive, computed } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../../api/client';
import type { TestSuite } from '../../types';

const props = defineProps<{ suites: TestSuite[] }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'created'): void }>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const form = reactive({ name: '', description: '', parentId: '' });
const loading = ref(false);
const error = ref('');

const flatSuites = computed(() => {
  const result: TestSuite[] = [];
  function traverse(list: TestSuite[]) {
    for (const s of list) {
      result.push(s);
      if (s.children) traverse(s.children);
    }
  }
  traverse(props.suites);
  return result;
});

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    await api.post(`/projects/${projectId.value}/test-suites`, {
      name: form.name,
      description: form.description || undefined,
      parentId: form.parentId || undefined,
    });
    emit('created');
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
  width: 420px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 500;
}

.form-group input,
.form-group textarea,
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
  margin-top: 16px;
}

.error {
  color: #dc3545;
  margin-bottom: 12px;
}
</style>
