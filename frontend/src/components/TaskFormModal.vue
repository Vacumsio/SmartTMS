<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>{{ isEdit ? 'Edit Task' : 'Create Task' }}</h3>

      <form @submit.prevent="submit">
        <!-- === СОХРАНЕННЫЕ ПОЛЯ ИЗ ТВОЕЙ ВЕРСИИ === -->

        <div class="form-group">
          <label>Title *</label>
          <input v-model="form.title" required />
        </div>

        <div class="form-group">
          <label>Description</label>
          <textarea v-model="form.description" rows="3"></textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Type</label>
            <select v-model="form.taskType">
              <option value="EPIC">Epic</option>
              <option value="STORY">Story</option>
              <option value="TASK">Task</option>
              <option value="SUBTASK">Sub-task</option>
            </select>
          </div>

          <div class="form-group">
            <label>Parent</label>
            <select v-model="form.parentId">
              <option value="">None</option>
              <option
                v-for="task in availableParents"
                :key="task.id"
                :value="task.id"
              >
                [{{ task.taskType }}] {{ task.title }}
              </option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Status</label>
            <select v-model="form.status">
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          <div class="form-group">
            <label>Priority</label>
            <select v-model="form.priority">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Assignee</label>
            <select v-model="form.assigneeId">
              <option value="">Unassigned</option>
              <option
                v-for="member in assignableMembers"
                :key="member.userId"
                :value="member.userId"
              >
                {{ member.user.name }} ({{ member.user.email }})
              </option>
            </select>
          </div>

          <div class="form-group">
            <label>Estimate</label>
            <input
              v-model="form.estimate"
              type="text"
              placeholder="e.g. 1h 30m or 90"
            />
            <span class="estimate-hint">{{ estimatePreview }}</span>
          </div>
        </div>

        <div class="form-group">
          <label>Tags</label>
          <div class="tags-section">
            <div class="selected-tags">
              <span
                v-for="tag in selectedTags"
                :key="tag.id"
                class="tag-chip"
                :style="tag.color ? { backgroundColor: tag.color } : {}"
              >
                {{ tag.name }}
                <button
                  type="button"
                  class="tag-remove"
                  @click="removeTag(tag.id)"
                >
                  ×
                </button>
              </span>
              <span v-if="selectedTags.length === 0" class="no-tags">
                No tags selected
              </span>
            </div>

            <div class="tag-selector">
              <select v-model="selectedTagId" @change="addTag">
                <option value="" disabled>Add tag...</option>
                <option
                  v-for="tag in availableTags"
                  :key="tag.id"
                  :value="tag.id"
                >
                  {{ tag.name }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <!-- ==================== NEW SECTION: AI SUGGESTIONS ==================== -->
        <div v-if="isEdit && props.task?.id" class="ai-suggestions-section">
          <h4>🤖 Semantic Test Coverage Suggestions</h4>

          <div v-if="suggestionsLoading" class="suggestions-loading">
            Analyzing task content...
          </div>

          <div v-else-if="suggestionsError" class="suggestions-error">
            {{ suggestionsError }}
          </div>

          <div v-else-if="suggestions.length === 0" class="suggestions-empty">
            No semantically similar test cases found for this task.
          </div>

          <ul v-else class="suggestions-list">
            <li
              v-for="sug in suggestions"
              :key="sug.testCaseId"
              class="suggestion-item"
            >
              <div class="suggestion-info">
                <span
                  class="similarity-score"
                  :class="getScoreClass(sug.similarityScore)"
                >
                  {{ (sug.similarityScore * 100).toFixed(1) }}% match
                </span>
                <span class="test-title">{{ sug.title }}</span>
              </div>

              <button
                type="button"
                class="btn-link-test"
                :disabled="linkingInProgress[sug.testCaseId]"
                @click="linkTestCase(sug.testCaseId)"
              >
                {{
                  linkingInProgress[sug.testCaseId] ? 'Linking...' : '+ Link'
                }}
              </button>
            </li>
          </ul>
        </div>
        <!-- ===================================================================== -->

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
import { computed, reactive, ref, onMounted, watch } from 'vue'; // Добавили watch
import { useRoute } from 'vue-router';
import { useTasks } from '../composables/useTasks';
import { useTags } from '../composables/useTags';
import { useProjectMembers } from '../composables/useProjectMembers';
// НОВЫЕ ИМПОРТЫ ДЛЯ AI
import { useTraceability } from '../composables/useTraceability';
import { useAiSuggestions } from '../composables/useAiSuggestions';
import { formatMinutes, parseDurationInput } from '../utils/time';
import type { Task, TaskPriority, TaskStatus, TaskType, Tag } from '../types';

const props = defineProps<{
  task: Task | null;
  defaultStatus: TaskStatus;
  defaultSprintId: string | null;
  allTasks: Task[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { createTask, updateTask } = useTasks(projectId.value);
const { members, fetchMembers } = useProjectMembers(projectId.value);
const { tags, fetchTags, addTagToTask, removeTagFromTask, getTaskTags } =
  useTags(projectId.value);

// НОВЫЕ ХУКИ
const { createLink } = useTraceability(projectId.value);
const {
  suggestions,
  loading: suggestionsLoading,
  error: suggestionsError,
  fetchSuggestions,
} = useAiSuggestions();

const isEdit = computed(() => !!props.task);

const availableParents = computed(() => {
  return props.allTasks.filter((t) => {
    if (props.task && t.id === props.task.id) return false;
    if (props.task && t.parentId === props.task.id) return false;
    return true;
  });
});

const selectedTags = ref<Tag[]>([]);
const selectedTagId = ref('');

const availableTags = computed(() => {
  const selectedIds = new Set(selectedTags.value.map((t) => t.id));
  return tags.value.filter((t) => !selectedIds.has(t.id));
});

const assignableMembers = computed(() => {
  return members.value.filter(
    (member) => member.role === 'member' || member.role === 'owner',
  );
});

// Статус загрузки для кнопок линковки в AI секции
const linkingInProgress = reactive<Record<string, boolean>>({});

// ВАЖНО: Сначала определяем form, потом зависимые от него computed
const form = reactive({
  title: props.task?.title || '',
  description: props.task?.description || '',
  status: props.task?.status || props.defaultStatus,
  priority: props.task?.priority || ('MEDIUM' as TaskPriority),
  taskType: props.task?.taskType || ('TASK' as TaskType),
  parentId: props.task?.parentId || '',
  assigneeId: props.task?.assigneeId || '',
  estimate:
    props.task?.estimateMinutes !== null &&
    props.task?.estimateMinutes !== undefined
      ? formatMinutes(props.task.estimateMinutes)
      : '',
});

const parsedEstimate = computed(() => parseDurationInput(form.estimate));

const estimatePreview = computed(() => {
  if (!form.estimate) return '';
  const minutes = parsedEstimate.value;
  if (minutes === null) return 'Invalid format';
  return `= ${formatMinutes(minutes)}`;
});

const loading = ref(false);
const error = ref('');

onMounted(async () => {
  await Promise.all([fetchTags(), fetchMembers()]);

  if (props.task) {
    try {
      selectedTags.value = await getTaskTags(props.task.id);

      // Загружаем рекомендации для существующей задачи
      void fetchSuggestions(projectId.value, props.task.id);
    } catch (e) {
      console.error('Failed to load task tags:', e);
    }
  }
});

// Реактивное обновление рекомендаций при изменении текста (опционально, но полезно)
watch(
  () => [form.title, form.description],
  () => {
    if (isEdit.value && props.task?.id) {
      void fetchSuggestions(projectId.value, props.task.id);
    }
  },
  { deep: true },
);

function addTag() {
  if (!selectedTagId.value) return;

  const tag = tags.value.find((t) => t.id === selectedTagId.value);
  if (tag && !selectedTags.value.some((t) => t.id === tag.id)) {
    selectedTags.value.push(tag);
  }

  selectedTagId.value = '';
}

function removeTag(tagId: string) {
  selectedTags.value = selectedTags.value.filter((t) => t.id !== tagId);
}

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    const estimateMinutes = form.estimate ? parsedEstimate.value : null;

    if (form.estimate && estimateMinutes === null) {
      error.value = 'Invalid estimate format';
      loading.value = false;
      return;
    }

    const payload = {
      title: form.title,
      description: form.description || undefined,
      status: form.status,
      priority: form.priority,
      taskType: form.taskType,
      parentId: form.parentId || undefined,
      sprintId: props.defaultSprintId || undefined,
      assigneeId: form.assigneeId || undefined,
      estimateMinutes,
    };

    let savedTask: Task;

    if (props.task) {
      savedTask = await updateTask(props.task.id, {
        ...payload,
        parentId: form.parentId || null,
      });

      await syncTags(props.task.id);
    } else {
      savedTask = await createTask(payload);

      if (savedTask) {
        await syncTags(savedTask.id);
      }
    }

    emit('saved');
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Failed to save task';
  } finally {
    loading.value = false;
  }
}

async function syncTags(taskId: string) {
  const currentTags = await getTaskTags(taskId);
  const currentIds = new Set(currentTags.map((t) => t.id));
  const selectedIds = new Set(selectedTags.value.map((t) => t.id));

  const toAdd = selectedTags.value.filter((t) => !currentIds.has(t.id));
  const toRemove = currentTags.filter((t) => !selectedIds.has(t.id));

  for (const tag of toAdd) {
    await addTagToTask(taskId, tag.id);
  }

  for (const tag of toRemove) {
    await removeTagFromTask(taskId, tag.id);
  }
}

/**
 * Метод для быстрой привязки рекомендованного тест-кейса к текущей задаче.
 */
async function linkTestCase(testCaseId: string) {
  if (!props.task?.id) return;

  linkingInProgress[testCaseId] = true;

  try {
    // Используем существующий сервис трассируемости
    await createLink(props.task.id, testCaseId);

    // После успешной привязки убираем эту рекомендацию из списка
    suggestions.value = suggestions.value.filter(
      (s) => s.testCaseId !== testCaseId,
    );

    console.log(`Linked test case ${testCaseId} to task ${props.task.id}`);
  } catch (e: unknown) {
    console.error('Failed to link test case', e);
    // Ошибка уже покажется глобальным тостом из client.ts
  } finally {
    delete linkingInProgress[testCaseId];
  }
}

function getScoreClass(score: number): string {
  if (score >= 0.8) return 'high-match';
  if (score >= 0.5) return 'medium-match';
  return 'low-match';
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
  width: 560px; /* Вернули ширину как в оригинале */
  max-height: 90vh;
  overflow-y: auto;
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

.estimate-hint {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #666;
}

.tags-section {
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 12px;
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 4px;
  background: #e9ecef;
  font-size: 13px;
}

.tag-remove {
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  padding: 0;
  margin-left: 4px;
}

.no-tags {
  color: #999;
  font-size: 13px;
  font-style: italic;
}

.tag-selector select {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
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

/* Styles for AI Suggestions Section */
.ai-suggestions-section {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px dashed #ccc;
}

.ai-suggestions-section h4 {
  margin-top: 0;
  color: #333;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.suggestions-loading,
.suggestions-error,
.suggestions-empty {
  padding: 12px;
  text-align: center;
  color: #666;
  font-size: 14px;
  background: #f8f9fa;
  border-radius: 4px;
}

.suggestions-error {
  color: #dc3545;
  background: #ffe7e7;
}

.suggestions-list {
  list-style: none;
  padding: 0;
  margin: 12px 0 0 0;
}

.suggestion-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  margin-bottom: 8px;
  transition: border-color 0.2s;
}

.suggestion-item:hover {
  border-color: #007bff;
}

.suggestion-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.similarity-score {
  font-size: 12px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 3px;
  width: fit-content;
}

.high-match {
  background: #d4edda;
  color: #155724;
}

.medium-match {
  background: #fff3cd;
  color: #856404;
}

.low-match {
  background: #f8d7da;
  color: #721c24;
}

.test-title {
  font-size: 14px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-link-test {
  background: none;
  border: 1px solid #007bff;
  color: #007bff;
  cursor: pointer;
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 4px;
  white-space: nowrap;
  margin-left: 12px;
}

.btn-link-test:hover:not(:disabled) {
  background: #e7f1ff;
}

.btn-link-test:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
