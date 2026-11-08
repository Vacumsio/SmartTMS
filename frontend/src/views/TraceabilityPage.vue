<template>
  <div>
    <div class="traceability-header">
      <h2>Traceability Matrix</h2>
    </div>

    <LoadingState v-if="loading || loadingMembers">Loading...</LoadingState>
    <div v-else-if="error" class="error">{{ error }}</div>

    <template v-else-if="matrix">
      <div class="stats-cards">
        <div class="stat-card">
          <span class="stat-value">{{ matrix.stats.totalTasks }}</span>
          <span class="stat-label">Total Tasks</span>
        </div>
        <div class="stat-card covered">
          <span class="stat-value">{{ matrix.stats.coveredTasks }}</span>
          <span class="stat-label">Covered Tasks</span>
        </div>
        <div class="stat-card uncovered">
          <span class="stat-value">{{ matrix.stats.uncoveredTasks }}</span>
          <span class="stat-label">Uncovered Tasks</span>
        </div>
        <div class="stat-card percentage">
          <span class="stat-value">{{ matrix.stats.coveragePercent }}%</span>
          <span class="stat-label">Coverage</span>
        </div>
      </div>

      <div class="matrix-section">
        <h3>Tasks with Test Coverage</h3>

        <div v-if="matrix.matrix.length === 0" class="empty">
          No tasks yet. Create tasks and link them to test cases.
        </div>

        <table v-else class="matrix-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Type</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Test Cases</th>
              <th>Coverage</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="row in matrix.matrix"
              :key="row.id"
              :class="{
                'row-covered': row.covered,
                'row-uncovered': !row.covered,
              }"
            >
              <td class="task-title">{{ row.title }}</td>

              <td>
                <span class="type-badge" :class="row.taskType.toLowerCase()">
                  {{ row.taskType }}
                </span>
              </td>

              <td>
                <span class="status-badge" :class="row.status.toLowerCase()">
                  {{ row.status }}
                </span>
              </td>

              <td>
                <span
                  class="priority-badge"
                  :class="row.priority.toLowerCase()"
                >
                  {{ row.priority }}
                </span>
              </td>

              <td class="test-cases-cell">
                <div class="test-cases-container">
                  <div v-if="row.testCases.length > 0" class="test-cases-list">
                    <div
                      v-for="testCase in row.testCases"
                      :key="testCase.id"
                      class="test-case-item"
                    >
                      <span class="tc-title">{{ testCase.title }}</span>
                      <span v-if="testCase.externalId" class="tc-external">
                        {{ testCase.externalId }}
                      </span>

                      <button
                        v-if="canEdit"
                        class="btn-remove"
                        title="Remove link"
                        @click="unlink(row.id, testCase.id)"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div v-else class="no-tests">No test cases linked</div>

                  <button
                    v-if="canEdit"
                    :ref="(el) => setButtonRef(row.id, el)"
                    class="btn-add-inline"
                    @click="openTaskDropdown(row.id)"
                  >
                    + Add Test Case
                  </button>
                </div>
              </td>

              <td>
                <span v-if="row.covered" class="coverage-badge covered">
                  ✓ Covered
                </span>
                <span v-else class="coverage-badge uncovered">
                  ✗ Not Covered
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="matrix.uncoveredTestCases.length > 0"
        class="uncovered-section"
      >
        <h3>
          Test Cases Without Linked Tasks ({{
            matrix.uncoveredTestCases.length
          }})
        </h3>

        <div class="uncovered-list">
          <div
            v-for="testCase in matrix.uncoveredTestCases"
            :key="testCase.id"
            class="uncovered-item"
          >
            <div class="uncovered-item-info">
              <span class="tc-title">{{ testCase.title }}</span>
              <span v-if="testCase.externalId" class="tc-external">
                {{ testCase.externalId }}
              </span>
              <span
                v-if="testCase.priority"
                class="priority-badge"
                :class="testCase.priority.toLowerCase()"
              >
                {{ testCase.priority }}
              </span>
            </div>

            <button
              v-if="canEdit"
              :ref="(el) => setTestCaseButtonRef(testCase.id, el)"
              class="btn-add-inline"
              @click="openTestCaseDropdown(testCase.id)"
            >
              + Link to Task
            </button>
          </div>
        </div>
      </div>
    </template>

    <Teleport to="body">
      <div
        v-if="activeDropdown"
        ref="popoverRef"
        class="traceability-popover"
        :style="popoverStyle"
      >
        <div class="popover-header">
          <input
            v-model="activeSearchQuery"
            type="text"
            class="popover-search"
            :placeholder="
              activeDropdown?.type === 'task'
                ? 'Search test case or suite...'
                : 'Search task...'
            "
          />

          <button class="popover-close" @click="closeDropdown">×</button>
        </div>

        <div class="popover-body">
          <template v-if="activeDropdown?.type === 'task'">
            <div v-if="visibleSuiteGroups.length === 0" class="popover-empty">
              No available test cases
            </div>

            <div
              v-for="group in visibleSuiteGroups"
              :key="group.id"
              class="suite-group"
            >
              <button class="suite-header" @click="toggleSuite(group.id)">
                <span class="suite-toggle">
                  {{ isSuiteExpanded(group.id) ? '▼' : '▶' }}
                </span>
                <span class="suite-name">{{ group.name }}</span>
                <span class="suite-count">{{ group.testCases.length }}</span>
              </button>

              <div v-if="isSuiteExpanded(group.id)" class="suite-items">
                <button
                  v-for="testCase in group.testCases"
                  :key="testCase.id"
                  class="popover-item"
                  @click="addLink(activeDropdown.id, testCase.id)"
                >
                  <span class="popover-item-title">
                    {{ testCase.title }}
                  </span>
                  <span
                    v-if="testCase.externalId"
                    class="popover-item-subtitle"
                  >
                    {{ testCase.externalId }}
                  </span>
                </button>
              </div>
            </div>
          </template>

          <template v-else-if="activeDropdown?.type === 'testCase'">
            <div v-if="visibleTasks.length === 0" class="popover-empty">
              No available tasks
            </div>

            <button
              v-for="task in visibleTasks"
              :key="task.id"
              class="popover-item"
              @click="addLink(task.id, activeDropdown.id)"
            >
              <span class="popover-item-title">
                <span
                  class="type-badge-small"
                  :class="task.taskType.toLowerCase()"
                >
                  {{ task.taskType }}
                </span>
                {{ task.title }}
              </span>
              <span class="popover-item-subtitle">
                {{ task.status }}
              </span>
            </button>
          </template>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  type ComponentPublicInstance,
  type CSSProperties,
} from 'vue';
import { useRoute } from 'vue-router';
import { useTraceability } from '../composables/useTraceability';
import { useProjectMembers } from '../composables/useProjectMembers';
import { api } from '../api/client';
import type { Task, TestCase, TestSuite } from '../types';

type DropdownType = 'task' | 'testCase';

interface ActiveDropdown {
  type: DropdownType;
  id: string;
}

interface FlatSuite {
  id: string;
  name: string;
  path: string;
  parentId: string | null;
}

interface TestCaseGroup {
  id: string;
  name: string;
  testCases: TestCase[];
}

interface LinkedTestCaseResponse {
  id: string;
  title: string;
  externalId: string | null;
  linkId: string;
  linkType: string;
  createdAt: string;
}

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { matrix, loading, error, fetchMatrix, createLink, removeLink } =
  useTraceability(projectId.value);

const {
  loading: loadingMembers,
  canEdit,
  fetchMembers,
} = useProjectMembers(projectId.value);

const allTestCases = ref<TestCase[]>([]);
const allTasks = ref<Task[]>([]);
const allSuites = ref<TestSuite[]>([]);

const taskButtonRefs = new Map<string, HTMLButtonElement>();
const testCaseButtonRefs = new Map<string, HTMLButtonElement>();

const activeDropdown = ref<ActiveDropdown | null>(null);
const taskSearchQueries = ref<Record<string, string>>({});
const testCaseSearchQueries = ref<Record<string, string>>({});
const expandedSuiteIds = ref<Set<string>>(new Set());

const popoverRef = ref<HTMLElement | null>(null);

const popoverStyle = ref<CSSProperties>({
  position: 'fixed',
  top: '0px',
  left: '0px',
  width: '380px',
  maxHeight: '460px',
  zIndex: 10000,
});

const activeSearchQuery = computed({
  get() {
    if (!activeDropdown.value) return '';

    if (activeDropdown.value.type === 'task') {
      return taskSearchQueries.value[activeDropdown.value.id] || '';
    }

    return testCaseSearchQueries.value[activeDropdown.value.id] || '';
  },
  set(value: string) {
    if (!activeDropdown.value) return;

    if (activeDropdown.value.type === 'task') {
      taskSearchQueries.value = {
        ...taskSearchQueries.value,
        [activeDropdown.value.id]: value,
      };
      return;
    }

    testCaseSearchQueries.value = {
      ...testCaseSearchQueries.value,
      [activeDropdown.value.id]: value,
    };
  },
});

const flatSuites = computed<FlatSuite[]>(() => {
  const result: FlatSuite[] = [];

  function walk(suites: TestSuite[], parentPath = '') {
    for (const suite of suites) {
      const path = parentPath ? `${parentPath} / ${suite.name}` : suite.name;

      result.push({
        id: suite.id,
        name: suite.name,
        path,
        parentId: suite.parentId,
      });

      if (suite.children && suite.children.length > 0) {
        walk(suite.children, path);
      }
    }
  }

  walk(allSuites.value);

  return result;
});

const suitePathById = computed(() => {
  const map = new Map<string, string>();

  for (const suite of flatSuites.value) {
    map.set(suite.id, suite.path);
  }

  return map;
});

const visibleSuiteGroups = computed<TestCaseGroup[]>(() => {
  if (!activeDropdown.value || activeDropdown.value.type !== 'task') {
    return [];
  }

  const row = matrix.value?.matrix.find(
    (item) => item.id === activeDropdown.value?.id,
  );
  const linkedIds = new Set(
    row?.testCases.map((testCase) => testCase.id) || [],
  );
  const query = activeSearchQuery.value.trim().toLowerCase();

  const groups = new Map<string, TestCaseGroup>();

  for (const testCase of allTestCases.value) {
    if (linkedIds.has(testCase.id)) continue;

    const suiteKey = testCase.suiteId || '__no_suite__';
    const suitePath = testCase.suiteId
      ? suitePathById.value.get(testCase.suiteId) || 'Unknown suite'
      : 'No suite';

    const matches =
      !query ||
      testCase.title.toLowerCase().includes(query) ||
      (testCase.externalId || '').toLowerCase().includes(query) ||
      suitePath.toLowerCase().includes(query);

    if (!matches) continue;

    if (!groups.has(suiteKey)) {
      groups.set(suiteKey, {
        id: suiteKey,
        name: suitePath,
        testCases: [],
      });
    }

    groups.get(suiteKey)?.testCases.push(testCase);
  }

  return Array.from(groups.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
});

const visibleTasks = computed<Task[]>(() => {
  if (!activeDropdown.value || activeDropdown.value.type !== 'testCase') {
    return [];
  }

  const testCaseId = activeDropdown.value.id;

  const linkedTaskIds = new Set(
    matrix.value?.matrix
      .filter((row) =>
        row.testCases.some((testCase) => testCase.id === testCaseId),
      )
      .map((row) => row.id) || [],
  );

  const query = activeSearchQuery.value.trim().toLowerCase();

  return allTasks.value
    .filter((task) => !linkedTaskIds.has(task.id))
    .filter((task) => {
      if (!query) return true;
      return task.title.toLowerCase().includes(query);
    })
    .sort((a, b) => a.title.localeCompare(b.title));
});

onMounted(async () => {
  await Promise.all([
    fetchMembers(),
    fetchMatrix(),
    fetchAllTestCases(),
    fetchAllTasks(),
    fetchAllSuites(),
  ]);

  document.addEventListener('mousedown', handleDocumentMouseDown);
  document.addEventListener('keydown', handleKeyDown);
  window.addEventListener('resize', updatePopoverPosition);
  window.addEventListener('scroll', updatePopoverPosition, true);
});

onUnmounted(() => {
  document.removeEventListener('mousedown', handleDocumentMouseDown);
  document.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('resize', updatePopoverPosition);
  window.removeEventListener('scroll', updatePopoverPosition, true);
});

async function fetchAllTestCases() {
  allTestCases.value = await api.get<TestCase[]>(
    `/projects/${projectId.value}/test-cases`,
  );
}

async function fetchAllTasks() {
  allTasks.value = await api.get<Task[]>(`/projects/${projectId.value}/tasks`);
}

async function fetchAllSuites() {
  allSuites.value = await api.get<TestSuite[]>(
    `/projects/${projectId.value}/test-suites`,
  );
}

function setButtonRef(
  taskId: string,
  element: Element | ComponentPublicInstance | null,
) {
  if (element instanceof HTMLButtonElement) {
    taskButtonRefs.set(taskId, element);
  } else {
    taskButtonRefs.delete(taskId);
  }
}

function setTestCaseButtonRef(
  testCaseId: string,
  element: Element | ComponentPublicInstance | null,
) {
  if (element instanceof HTMLButtonElement) {
    testCaseButtonRefs.set(testCaseId, element);
  } else {
    testCaseButtonRefs.delete(testCaseId);
  }
}

function openTaskDropdown(taskId: string) {
  if (
    activeDropdown.value?.type === 'task' &&
    activeDropdown.value.id === taskId
  ) {
    closeDropdown();
    return;
  }

  activeDropdown.value = {
    type: 'task',
    id: taskId,
  };

  taskSearchQueries.value = {
    ...taskSearchQueries.value,
    [taskId]: '',
  };

  expandedSuiteIds.value = new Set(
    visibleSuiteGroups.value.map((group) => group.id),
  );

  nextTick(() => {
    expandedSuiteIds.value = new Set(
      visibleSuiteGroups.value.map((group) => group.id),
    );
    updatePopoverPosition();
  });
}

function openTestCaseDropdown(testCaseId: string) {
  if (
    activeDropdown.value?.type === 'testCase' &&
    activeDropdown.value.id === testCaseId
  ) {
    closeDropdown();
    return;
  }

  activeDropdown.value = {
    type: 'testCase',
    id: testCaseId,
  };

  testCaseSearchQueries.value = {
    ...testCaseSearchQueries.value,
    [testCaseId]: '',
  };

  nextTick(() => {
    updatePopoverPosition();
  });
}

function closeDropdown() {
  activeDropdown.value = null;
}

function toggleSuite(suiteId: string) {
  const next = new Set(expandedSuiteIds.value);

  if (next.has(suiteId)) {
    next.delete(suiteId);
  } else {
    next.add(suiteId);
  }

  expandedSuiteIds.value = next;

  nextTick(() => {
    updatePopoverPosition();
  });
}

function isSuiteExpanded(suiteId: string) {
  return expandedSuiteIds.value.has(suiteId);
}

function getActiveButton(): HTMLButtonElement | null {
  if (!activeDropdown.value) return null;

  if (activeDropdown.value.type === 'task') {
    return taskButtonRefs.get(activeDropdown.value.id) || null;
  }

  return testCaseButtonRefs.get(activeDropdown.value.id) || null;
}

function updatePopoverPosition() {
  if (!activeDropdown.value) return;

  const button = getActiveButton();
  if (!button) return;

  const rect = button.getBoundingClientRect();

  const popoverWidth = 380;
  const preferredHeight = 460;
  const gap = 8;

  const spaceBelow = window.innerHeight - rect.bottom - gap;
  const spaceAbove = rect.top - gap;

  const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
  const availableHeight = openUp ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(180, Math.min(preferredHeight, availableHeight));

  let left = rect.left;
  if (left + popoverWidth > window.innerWidth - gap) {
    left = window.innerWidth - popoverWidth - gap;
  }

  if (left < gap) {
    left = gap;
  }

  const estimatedPopoverHeight = Math.min(
    maxHeight,
    popoverRef.value?.offsetHeight || maxHeight,
  );

  const top = openUp
    ? Math.max(gap, rect.top - estimatedPopoverHeight - gap)
    : rect.bottom + gap;

  popoverStyle.value = {
    position: 'fixed',
    top: `${top}px`,
    left: `${left}px`,
    width: `${popoverWidth}px`,
    maxHeight: `${maxHeight}px`,
    zIndex: 10000,
  };
}

function handleDocumentMouseDown(event: MouseEvent) {
  if (!activeDropdown.value) return;

  const target = event.target as Node | null;
  if (!target) return;

  if (popoverRef.value?.contains(target)) {
    return;
  }

  const button = getActiveButton();
  if (button?.contains(target)) {
    return;
  }

  closeDropdown();
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeDropdown();
  }
}

async function addLink(taskId: string, testCaseId: string) {
  try {
    await createLink(taskId, testCaseId);
    closeDropdown();
  } catch (e: any) {
    console.error('Add link failed', e);
  }
}

async function unlink(taskId: string, testCaseId: string) {
  if (!confirm('Remove this test case link?')) return;

  try {
    const links = await api.get<LinkedTestCaseResponse[]>(
      `/projects/${projectId.value}/traceability/tasks/${taskId}`,
    );

    const link = links.find((item) => item.id === testCaseId);

    if (link) {
      await removeLink(link.linkId);
    }
  } catch (e: any) {
    console.error('Unlink failed', e);
  }
}
</script>

<style scoped>
.traceability-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

.stat-card {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 8px;
  text-align: center;
}

.stat-card.covered {
  background: #e7ffe7;
}

.stat-card.uncovered {
  background: #ffe7e7;
}

.stat-card.percentage {
  background: #e7f1ff;
}

.stat-value {
  display: block;
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #666;
}

.matrix-section {
  margin-bottom: 32px;
}

.matrix-section h3 {
  margin-bottom: 12px;
}

.matrix-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
}

.matrix-table th,
.matrix-table td {
  padding: 12px;
  border: 1px solid #e0e0e0;
  text-align: left;
  vertical-align: top;
}

.matrix-table th {
  background: #f8f9fa;
  font-weight: 600;
}

.row-covered {
  background: #fafffa;
}

.row-uncovered {
  background: #fffafa;
}

.task-title {
  font-weight: 500;
}

.type-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
  font-weight: 600;
}

.type-badge-small {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 2px;
  text-transform: uppercase;
  font-weight: 600;
  margin-right: 4px;
}

.type-badge.epic,
.type-badge-small.epic {
  background: #e8d5f5;
  color: #7b2cbf;
}

.type-badge.story,
.type-badge-small.story {
  background: #d5e8f5;
  color: #1d6fa5;
}

.type-badge.task,
.type-badge-small.task {
  background: #e8f5d5;
  color: #4a7c1d;
}

.type-badge.subtask,
.type-badge-small.subtask {
  background: #f5f5f5;
  color: #666;
}

.status-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 3px;
  text-transform: uppercase;
}

.status-badge.todo {
  background: #e9ecef;
  color: #666;
}

.status-badge.in_progress {
  background: #fff3cd;
  color: #856404;
}

.status-badge.done {
  background: #e7ffe7;
  color: #28a745;
}

.priority-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  background: #eee;
}

.priority-low {
  background: #e9ecef;
  color: #8b8b8b;
}

.priority-medium {
  background: #fff3cd;
  color: #ffa500;
}

.priority-high {
  background: #ffe7e7;
  color: #ff6b6b;
}

.priority-critical {
  background: #ffe7e7;
  color: #ff0000;
}

.test-cases-cell {
  min-width: 320px;
}

.test-cases-container {
  position: relative;
}

.test-cases-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.test-case-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: #f8f9fa;
  border-radius: 4px;
  font-size: 13px;
}

.tc-title {
  font-weight: 500;
  flex: 1;
}

.tc-external {
  color: #999;
  font-size: 12px;
}

.btn-remove {
  background: none;
  border: none;
  color: #dc3545;
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.btn-remove:hover {
  background: #ffe7e7;
}

.no-tests {
  display: block;
  color: #999;
  font-size: 13px;
  font-style: italic;
  margin-bottom: 12px;
  line-height: 1.4;
}

.btn-add-inline {
  background: none;
  border: 1px dashed #007bff;
  color: #007bff;
  cursor: pointer;
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 4px;
  transition: all 0.2s;
}

.btn-add-inline:hover {
  background: #e7f1ff;
}

.coverage-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 3px;
  text-transform: uppercase;
  font-weight: 600;
}

.coverage-badge.covered {
  background: #e7ffe7;
  color: #28a745;
}

.coverage-badge.uncovered {
  background: #ffe7e7;
  color: #dc3545;
}

.uncovered-section {
  margin-top: 32px;
}

.uncovered-section h3 {
  margin-bottom: 12px;
}

.uncovered-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.uncovered-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 12px;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
}

.uncovered-item-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.empty {
  color: #999;
  text-align: center;
  padding: 40px;
}

.error {
  color: #dc3545;
}
</style>

<style>
.traceability-popover {
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.22);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.popover-header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.popover-search {
  flex: 1;
  border: none;
  outline: none;
  padding: 12px;
  font-size: 13px;
}

.popover-search:focus {
  background: #f8f9fa;
}

.popover-close {
  border: none;
  background: none;
  color: #999;
  font-size: 22px;
  padding: 8px 12px;
  cursor: pointer;
}

.popover-close:hover {
  color: #dc3545;
}

.popover-body {
  overflow-y: auto;
  padding: 8px 0;
}

.suite-group {
  margin-bottom: 4px;
}

.suite-header {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: none;
  background: #f8f9fa;
  cursor: pointer;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
}

.suite-header:hover {
  background: #e9ecef;
}

.suite-toggle {
  width: 12px;
  color: #666;
  font-size: 10px;
}

.suite-name {
  flex: 1;
}

.suite-count {
  color: #999;
  font-size: 12px;
  font-weight: normal;
}

.suite-items {
  padding-left: 18px;
}

.popover-item {
  width: 100%;
  display: block;
  border: none;
  background: #fff;
  text-align: left;
  padding: 10px 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
}

.popover-item:hover {
  background: #e7f1ff;
}

.popover-item-title {
  display: block;
  font-size: 13px;
  font-weight: 500;
}

.popover-item-subtitle {
  display: block;
  margin-top: 2px;
  color: #999;
  font-size: 11px;
}

.popover-empty {
  padding: 24px 12px;
  text-align: center;
  color: #999;
  font-size: 13px;
}
</style>
