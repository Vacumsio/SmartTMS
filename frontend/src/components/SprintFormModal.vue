<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>{{ isEdit ? 'Edit Sprint' : 'Create Sprint' }}</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Name *</label>
          <input v-model="form.name" required placeholder="Sprint 1" />
        </div>

        <div class="form-group">
          <label>Goal</label>
          <textarea
            v-model="form.goal"
            rows="3"
            placeholder="What should be achieved in this sprint?"
          ></textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Start Date</label>
            <input v-model="form.startDate" type="date" />
          </div>

          <div class="form-group">
            <label>End Date</label>
            <input v-model="form.endDate" type="date" />
          </div>
        </div>

        <div v-if="error" class="error">{{ error }}</div>

        <div class="modal-actions">
          <button type="button" @click="$emit('close')">Cancel</button>
          <button type="submit" :disabled="loading">
            {{ loading ? 'Saving...' : 'Save' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useSprints } from '../composables/useSprints';
import type { Sprint } from '../types';

const props = defineProps<{
  sprint: Sprint | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { createSprint, updateSprint } = useSprints(projectId.value);

const isEdit = computed(() => !!props.sprint);

const form = reactive({
  name: props.sprint?.name || '',
  goal: props.sprint?.goal || '',
  startDate: props.sprint?.startDate ? props.sprint.startDate.slice(0, 10) : '',
  endDate: props.sprint?.endDate ? props.sprint.endDate.slice(0, 10) : '',
});

const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    const payload = {
      name: form.name,
      goal: form.goal || undefined,
      startDate: form.startDate || undefined,
      endDate: form.endDate || undefined,
    };

    if (props.sprint) {
      await updateSprint(props.sprint.id, payload);
    } else {
      await createSprint(payload);
    }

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

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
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
.form-group textarea {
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
