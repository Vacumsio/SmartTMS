<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>{{ isEdit ? 'Edit CI Integration' : 'Add CI Integration' }}</h3>
      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Name *</label>
          <input
            v-model="form.name"
            required
            placeholder="e.g. GitLab CI Trigger"
          />
        </div>

        <div class="form-group">
          <label>Provider</label>
          <select v-model="form.provider">
            <option value="generic">Generic</option>
            <option value="github">GitHub</option>
            <option value="gitlab" disabled>GitLab (coming soon)</option>
          </select>
        </div>

        <div class="form-group">
          <label>Base URL *</label>
          <input
            v-model="form.baseUrl"
            required
            placeholder="https://ci.example.com/api/trigger"
          />
          <small>URL that accepts POST request to start pipeline</small>
        </div>

        <div class="form-group">
          <label>Pipeline Reference</label>
          <input
            v-model="form.pipelineReference"
            placeholder="e.g. main, project-id"
          />
        </div>

        <div class="form-group">
          <label
            >Token {{ isEdit ? '(leave empty to keep unchanged)' : '*' }}</label
          >
          <input
            v-model="form.token"
            type="password"
            :required="!isEdit"
            placeholder="External CI token"
          />
          <small class="warning"
            >Token is stored encrypted and never shown again.</small
          >
        </div>

        <div class="form-group checkbox">
          <label>
            <input type="checkbox" v-model="form.enabled" />
            Enabled
          </label>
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
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useIntegrations } from '../../composables/useIntegrations';
import type { CiIntegration } from '../../types';

const props = defineProps<{ integration: CiIntegration | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
const isEdit = computed(() => !!props.integration);

const { createIntegration, updateIntegration } = useIntegrations(
  projectId.value,
);

const form = reactive({
  name: '',
  provider: 'generic',
  baseUrl: '',
  pipelineReference: '',
  token: '',
  enabled: true,
});

const loading = ref(false);
const error = ref('');

onMounted(() => {
  if (props.integration) {
    form.name = props.integration.name;
    form.provider = props.integration.provider;
    form.baseUrl = props.integration.baseUrl;
    form.pipelineReference = props.integration.pipelineReference || '';
    form.enabled = props.integration.enabled;
  }
});

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    const payload: any = {
      name: form.name,
      provider: form.provider,
      baseUrl: form.baseUrl,
      pipelineReference: form.pipelineReference || undefined,
      enabled: form.enabled,
    };

    if (form.token) {
      payload.token = form.token;
    }

    if (isEdit.value && props.integration) {
      await updateIntegration(props.integration.id, payload);
    } else {
      await createIntegration(payload);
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
  width: 480px;
  max-height: 90vh;
  overflow-y: auto;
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
.form-group select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.form-group small {
  color: #666;
  font-size: 12px;
}

.form-group small.warning {
  color: #dc3545;
}

.form-group.checkbox label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: normal;
}

.form-group.checkbox input {
  width: auto;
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
