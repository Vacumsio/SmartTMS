<template>
  <div>
    <div class="integrations-header">
      <h2>CI Integrations</h2>
      <button class="btn-primary" @click="openCreateModal">
        Add Integration
      </button>
    </div>

    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else class="integrations-list">
      <div v-if="integrations.length === 0" class="empty">
        No CI integrations configured yet.
      </div>

      <div
        v-for="integration in integrations"
        :key="integration.id"
        class="integration-card"
      >
        <div class="integration-info">
          <div class="integration-name">
            {{ integration.name }}
            <span v-if="!integration.enabled" class="disabled-badge"
              >Disabled</span
            >
          </div>
          <div class="integration-meta">
            <span class="provider-badge">{{ integration.provider }}</span>
            <span class="base-url">{{ integration.baseUrl }}</span>
            <span v-if="integration.pipelineReference" class="pipeline-ref">
              Ref: {{ integration.pipelineReference }}
            </span>
          </div>
        </div>

        <div class="integration-actions">
          <button
            class="btn-trigger"
            :disabled="!integration.enabled || triggeringId === integration.id"
            @click="trigger(integration)"
          >
            {{ triggeringId === integration.id ? 'Triggering...' : 'Trigger' }}
          </button>
          <button class="btn-link" @click="openEditModal(integration)">
            Edit
          </button>
          <button
            class="btn-link danger"
            @click="removeIntegration(integration)"
          >
            Delete
          </button>
        </div>
      </div>
    </div>

    <IntegrationFormModal
      v-if="showFormModal"
      :integration="editingIntegration"
      @close="closeFormModal"
      @saved="onFormSaved"
    />

    <div
      v-if="triggerResult"
      class="trigger-result-overlay"
      @click.self="triggerResult = null"
    >
      <div class="trigger-result-modal">
        <h3>Trigger Result</h3>
        <div v-if="triggerResult.success" class="success-message">
          Pipeline triggered successfully. Status: {{ triggerResult.status }}
        </div>
        <div v-else class="error-message">Failed to trigger pipeline.</div>
        <pre class="response-body">{{
          JSON.stringify(triggerResult.response, null, 2)
        }}</pre>
        <button @click="triggerResult = null">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useIntegrations } from '../composables/useIntegrations';
import IntegrationFormModal from '../components/integrations/IntegrationFormModal.vue';
import type { CiIntegration, TriggerResult } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const {
  integrations,
  loading,
  error,
  fetchIntegrations,
  deleteIntegration,
  triggerIntegration,
} = useIntegrations(projectId.value);

const showFormModal = ref(false);
const editingIntegration = ref<CiIntegration | null>(null);
const triggeringId = ref<string | null>(null);
const triggerResult = ref<TriggerResult | null>(null);

onMounted(() => {
  fetchIntegrations();
});

function openCreateModal() {
  editingIntegration.value = null;
  showFormModal.value = true;
}

function openEditModal(integration: CiIntegration) {
  editingIntegration.value = integration;
  showFormModal.value = true;
}

function closeFormModal() {
  showFormModal.value = false;
  editingIntegration.value = null;
}

async function onFormSaved() {
  closeFormModal();
  await fetchIntegrations();
}

async function removeIntegration(integration: CiIntegration) {
  if (!confirm(`Delete integration "${integration.name}"?`)) return;
  await deleteIntegration(integration.id);
}

async function trigger(integration: CiIntegration) {
  triggeringId.value = integration.id;
  try {
    const result = await triggerIntegration(integration.id);
    triggerResult.value = result;
  } catch (e: any) {
    triggerResult.value = {
      success: false,
      status: 0,
      response: { error: e.message },
    };
  } finally {
    triggeringId.value = null;
  }
}
</script>

<style scoped>
.integrations-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.btn-primary {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.integrations-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.integration-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fff;
}

.integration-name {
  font-weight: 600;
  margin-bottom: 4px;
}

.disabled-badge {
  font-size: 11px;
  background: #e9ecef;
  padding: 2px 6px;
  border-radius: 3px;
  margin-left: 8px;
}

.integration-meta {
  display: flex;
  gap: 12px;
  font-size: 13px;
  color: #666;
}

.provider-badge {
  background: #e7f1ff;
  color: #007bff;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
  font-size: 11px;
}

.base-url {
  font-family: monospace;
}

.pipeline-ref {
  color: #999;
}

.integration-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.btn-trigger {
  padding: 6px 12px;
  background: #28a745;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-trigger:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.btn-link {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
  padding: 0;
}

.btn-link.danger {
  color: #dc3545;
}

.empty {
  color: #999;
  text-align: center;
  padding: 40px;
}

.loading {
  color: #666;
}

.error {
  color: #dc3545;
}

.trigger-result-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.trigger-result-modal {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

.trigger-result-modal h3 {
  margin-top: 0;
}

.success-message {
  color: #28a745;
  margin-bottom: 12px;
}

.error-message {
  color: #dc3545;
  margin-bottom: 12px;
}

.response-body {
  background: #f8f9fa;
  padding: 12px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 12px;
  overflow-x: auto;
  margin-bottom: 16px;
}

.trigger-result-modal button {
  padding: 8px 16px;
  cursor: pointer;
}
</style>
