<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal wide">
      <h3>{{ isEdit ? 'Edit Test Case' : 'Create Test Case' }}</h3>
      <form @submit.prevent="submit">
        <div class="form-row">
          <div class="form-group">
            <label>Title *</label>
            <input v-model="form.title" required />
          </div>
          <div class="form-group">
            <label>External ID</label>
            <input v-model="form.externalId" placeholder="auth/login_valid" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Suite</label>
            <select v-model="form.suiteId">
              <option value="">None</option>
              <option
                v-for="suite in flatSuites"
                :key="suite.id"
                :value="suite.id"
              >
                {{ suite.name }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>Priority</label>
            <select v-model="form.priority">
              <option value="">None</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>Description</label>
          <textarea v-model="form.description" rows="2"></textarea>
        </div>

        <div class="form-group">
          <label>Preconditions</label>
          <textarea v-model="form.preconditions" rows="2"></textarea>
        </div>

        <div class="steps-section">
          <div class="steps-header">
            <h4>Steps</h4>
            <button type="button" class="btn-small" @click="addStep">
              + Add Step
            </button>
          </div>
          <div
            v-for="(step, index) in form.steps"
            :key="index"
            class="step-item"
          >
            <div class="step-number">{{ index + 1 }}</div>
            <div class="step-fields">
              <input v-model="step.action" placeholder="Action" required />
              <input
                v-model="step.expectedResult"
                placeholder="Expected result"
                required
              />
              <input
                v-model="step.testData"
                placeholder="Test data (optional)"
              />
            </div>
            <button
              type="button"
              class="remove-step"
              @click="removeStep(index)"
            >
              ×
            </button>
          </div>
          <div v-if="form.steps.length === 0" class="no-steps">
            No steps. Add at least one step.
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
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../../api/client';
import type { TestCase, TestSuite } from '../../types';

const props = defineProps<{
  testCase: TestCase | null;
  suites: TestSuite[];
  defaultSuiteId: string | null;
}>();

const emit = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);
const isEdit = computed(() => !!props.testCase);

const form = reactive({
  title: '',
  description: '',
  preconditions: '',
  externalId: '',
  priority: '',
  suiteId: props.defaultSuiteId || '',
  steps: [] as { action: string; expectedResult: string; testData: string }[],
});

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

onMounted(() => {
  if (props.testCase) {
    form.title = props.testCase.title;
    form.description = props.testCase.description || '';
    form.preconditions = props.testCase.preconditions || '';
    form.externalId = props.testCase.externalId || '';
    form.priority = props.testCase.priority || '';
    form.suiteId = props.testCase.suiteId || '';
    form.steps = props.testCase.steps.map((s) => ({
      action: s.action,
      expectedResult: s.expectedResult,
      testData: s.testData || '',
    }));
  } else {
    addStep();
  }
});

function addStep() {
  form.steps.push({ action: '', expectedResult: '', testData: '' });
}

function removeStep(index: number) {
  form.steps.splice(index, 1);
}

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const payload = {
      title: form.title,
      description: form.description || undefined,
      preconditions: form.preconditions || undefined,
      externalId: form.externalId || undefined,
      priority: form.priority || undefined,
      suiteId: form.suiteId || undefined,
      steps: form.steps.map((s, i) => ({
        stepNumber: i + 1,
        action: s.action,
        expectedResult: s.expectedResult,
        testData: s.testData || undefined,
      })),
    };

    if (isEdit.value && props.testCase) {
      await api.patch(
        `/projects/${projectId.value}/test-cases/${props.testCase.id}`,
        payload,
      );
    } else {
      await api.post(`/projects/${projectId.value}/test-cases`, payload);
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
  max-height: 90vh;
  overflow-y: auto;
}

.modal.wide {
  width: 700px;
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
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.steps-section {
  margin-top: 24px;
  border-top: 1px solid #e0e0e0;
  padding-top: 16px;
}

.steps-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.steps-header h4 {
  margin: 0;
}

.btn-small {
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
}

.step-item {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  align-items: flex-start;
}

.step-number {
  width: 24px;
  height: 24px;
  background: #e9ecef;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  flex-shrink: 0;
  margin-top: 8px;
}

.step-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-fields input {
  width: 100%;
  padding: 6px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.remove-step {
  background: none;
  border: none;
  color: #dc3545;
  cursor: pointer;
  font-size: 18px;
  padding: 4px;
}

.no-steps {
  color: #999;
  font-size: 13px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.error {
  color: #dc3545;
  margin-top: 12px;
}
</style>
