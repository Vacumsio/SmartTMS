<template>
  <div class="test-management">
    <div class="suites-panel">
      <div class="panel-header">
        <h3>Test Suites</h3>
        <button class="btn-small" @click="showCreateSuiteModal = true">
          + Suite
        </button>
      </div>
      <SuiteTree
        v-if="!suitesLoading"
        :suites="suites"
        :selected-suite-id="selectedSuiteId"
        @select="selectSuite"
        @delete="handleDeleteSuite"
      />
      <div v-else class="loading">Loading...</div>
      <div
        class="all-cases-link"
        :class="{ active: !selectedSuiteId }"
        @click="selectSuite(null)"
      >
        All Test Cases
      </div>
    </div>

    <div class="cases-panel">
      <div class="panel-header">
        <h3>Test Cases</h3>
        <button class="btn-primary" @click="openCreateCase">
          Create Test Case
        </button>
      </div>
      <TestCaseList
        v-if="!casesLoading"
        :test-cases="testCases"
        @edit="openEditCase"
        @delete="deleteCase"
      />
      <div v-else class="loading">Loading...</div>
    </div>

    <CreateSuiteModal
      v-if="showCreateSuiteModal"
      :suites="suites"
      @close="showCreateSuiteModal = false"
      @created="onSuiteCreated"
    />

    <TestCaseFormModal
      v-if="showCaseFormModal"
      :test-case="editingTestCase"
      :suites="suites"
      :default-suite-id="selectedSuiteId"
      @close="closeCaseForm"
      @saved="onCaseSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useTestSuites } from '../composables/useTestSuites';
import { useTestCases } from '../composables/useTestCases';
import SuiteTree from '../components/test-management/SuiteTree.vue';
import TestCaseList from '../components/test-management/TestCaseList.vue';
import CreateSuiteModal from '../components/test-management/CreateSuiteModal.vue';
import TestCaseFormModal from '../components/test-management/TestCaseFormModal.vue';
import type { TestCase, TestSuite } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const {
  suites,
  loading: suitesLoading,
  fetchSuites,
  deleteSuite,
} = useTestSuites(projectId.value);

const {
  testCases,
  loading: casesLoading,
  fetchTestCases,
  deleteTestCase,
} = useTestCases(projectId.value);

const selectedSuiteId = ref<string | null>(null);
const showCreateSuiteModal = ref(false);
const showCaseFormModal = ref(false);
const editingTestCase = ref<TestCase | null>(null);

onMounted(() => {
  fetchSuites();
  fetchTestCases();
});

function selectSuite(suiteId: string | null) {
  selectedSuiteId.value = suiteId;
  fetchTestCases(suiteId ?? undefined);
}

function openCreateCase() {
  editingTestCase.value = null;
  showCaseFormModal.value = true;
}

function openEditCase(testCase: TestCase) {
  editingTestCase.value = testCase;
  showCaseFormModal.value = true;
}

function closeCaseForm() {
  showCaseFormModal.value = false;
  editingTestCase.value = null;
}

async function onSuiteCreated() {
  showCreateSuiteModal.value = false;
  await fetchSuites();
}

async function onCaseSaved() {
  closeCaseForm();
  await fetchTestCases(selectedSuiteId.value ?? undefined);
}

async function deleteCase(testCase: TestCase) {
  if (!confirm('Delete test case?')) return;
  await deleteTestCase(testCase.id);
}

async function handleDeleteSuite(suite: TestSuite) {
  if (!confirm('Delete suite and all its cases?')) return;
  await deleteSuite(suite.id);
  if (selectedSuiteId.value === suite.id) {
    selectedSuiteId.value = null;
    fetchTestCases();
  }
}
</script>

<style scoped>
.test-management {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 24px;
  height: calc(100vh - 180px);
}

.suites-panel,
.cases-panel {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  overflow-y: auto;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.panel-header h3 {
  margin: 0;
}

.btn-small {
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
}

.btn-primary {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.all-cases-link {
  margin-top: 16px;
  padding: 8px;
  cursor: pointer;
  color: #007bff;
  border-radius: 4px;
}

.all-cases-link.active {
  background: #e7f1ff;
  font-weight: 600;
}

.loading {
  color: #666;
}
</style>
