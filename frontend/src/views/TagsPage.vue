<template>
  <div>
    <div class="tags-header">
      <h2>Project Tags</h2>
      <button v-if="canEdit" class="btn-primary" @click="openCreateModal">
        Create Tag
      </button>
    </div>

    <div v-if="loading || loadingMembers" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else class="tags-content">
      <div v-if="tags.length === 0" class="empty">
        No tags yet. Create your first tag!
      </div>

      <div v-else class="tags-list">
        <div v-for="tag in tags" :key="tag.id" class="tag-card">
          <div class="tag-info">
            <span
              class="tag-color-badge"
              :style="{ backgroundColor: tag.color || '#e9ecef' }"
            ></span>
            <span class="tag-name">{{ tag.name }}</span>
            <span v-if="tag.color" class="tag-color-code">{{ tag.color }}</span>
          </div>

          <div class="tag-actions">
            <button v-if="canEdit" class="btn-link" @click="openEditModal(tag)">
              Edit
            </button>
            <button
              v-if="canEdit"
              class="btn-link danger"
              @click="removeTag(tag)"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showTagModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <h3>{{ editingTag ? 'Edit Tag' : 'Create Tag' }}</h3>

        <form @submit.prevent="submitTag">
          <div class="form-group">
            <label>Name *</label>
            <input v-model="tagForm.name" required maxlength="50" />
          </div>

          <div class="form-group">
            <label>Color</label>

            <div class="color-section">
              <div class="color-picker-row">
                <input
                  v-model="tagForm.color"
                  type="text"
                  class="color-input"
                  placeholder="#ff5733"
                  pattern="^#[0-9a-fA-F]{6}$"
                  @input="onColorInput"
                />

                <div class="color-native-wrapper">
                  <input
                    :value="tagForm.color || '#e9ecef'"
                    type="color"
                    class="color-native"
                    title="Choose color"
                    @change="onNativeColorChange"
                  />
                  <span class="color-native-label">Pick</span>
                </div>

                <button
                  v-if="tagForm.color"
                  type="button"
                  class="btn-reset-color"
                  @click="tagForm.color = ''"
                >
                  Reset
                </button>
              </div>

              <div class="color-presets">
                <button
                  v-for="color in colorPresets"
                  :key="color"
                  type="button"
                  class="color-preset"
                  :class="{ active: tagForm.color === color }"
                  :style="{ backgroundColor: color }"
                  :title="color"
                  @click="tagForm.color = color"
                ></button>
              </div>

              <div
                v-if="tagForm.color && isValidColor(tagForm.color)"
                class="color-preview"
                :style="{ backgroundColor: tagForm.color }"
              >
                <span :style="{ color: getTextColor(tagForm.color) }">
                  Preview: {{ tagForm.name || 'Tag Name' }}
                </span>
                <span class="contrast-hint">
                  Text:
                  {{
                    getTextColor(tagForm.color) === '#ffffff' ? 'White' : 'Dark'
                  }}
                </span>
              </div>

              <div
                v-if="tagForm.color && !isValidColor(tagForm.color)"
                class="color-error"
              >
                Invalid hex color. Use format #ff5733
              </div>
            </div>
          </div>

          <div v-if="tagFormError" class="error">{{ tagFormError }}</div>

          <div class="modal-actions">
            <button type="button" @click="closeModal">Cancel</button>
            <button
              type="submit"
              :disabled="
                tagSubmitting ||
                (tagForm.color !== '' && !isValidColor(tagForm.color))
              "
            >
              {{ tagSubmitting ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useTags } from '../composables/useTags';
import { useProjectMembers } from '../composables/useProjectMembers';
import type { Tag } from '../types';

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { tags, loading, error, fetchTags, createTag, updateTag, deleteTag } =
  useTags(projectId.value);

const {
  loading: loadingMembers,
  canEdit,
  fetchMembers,
} = useProjectMembers(projectId.value);

const showTagModal = ref(false);
const editingTag = ref<Tag | null>(null);
const tagSubmitting = ref(false);
const tagFormError = ref('');

const tagForm = reactive({
  name: '',
  color: '',
});

const colorPresets = [
  // Красные / Оранжевые
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  // Зелёные
  '#84cc16',
  '#22c55e',
  '#10b981',
  '#14b8a6',
  // Синие / Фиолетовые
  '#06b6d4',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  // Розовые / Серые
  '#ec4899',
  '#f43f5e',
  '#64748b',
  '#78716c',
];

function isValidColor(color: string): boolean {
  if (!color) return true;
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

function getTextColor(bgColor: string): string {
  if (!bgColor) return '#000000';

  const hex = bgColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return luminance > 0.5 ? '#000000' : '#ffffff';
}

function onColorInput() {
  if (tagForm.color && !tagForm.color.startsWith('#')) {
    tagForm.color = '#' + tagForm.color;
  }
}

function onNativeColorChange(event: Event) {
  const input = event.target as HTMLInputElement;
  tagForm.color = input.value;
}

onMounted(async () => {
  await Promise.all([fetchMembers(), fetchTags()]);
});

function openCreateModal() {
  editingTag.value = null;
  tagForm.name = '';
  tagForm.color = '';
  tagFormError.value = '';
  showTagModal.value = true;
}

function openEditModal(tag: Tag) {
  editingTag.value = tag;
  tagForm.name = tag.name;
  tagForm.color = tag.color || '';
  tagFormError.value = '';
  showTagModal.value = true;
}

function closeModal() {
  showTagModal.value = false;
  editingTag.value = null;
  tagForm.name = '';
  tagForm.color = '';
  tagFormError.value = '';
}

async function submitTag() {
  if (tagForm.color && !isValidColor(tagForm.color)) {
    tagFormError.value = 'Invalid color format';
    return;
  }

  tagSubmitting.value = true;
  tagFormError.value = '';

  try {
    const payload = {
      name: tagForm.name,
      color: tagForm.color || undefined,
    };

    if (editingTag.value) {
      await updateTag(editingTag.value.id, payload);
    } else {
      await createTag(payload);
    }

    closeModal();
    await fetchTags();
  } catch (e: unknown) {
    tagFormError.value = e instanceof Error ? e.message : 'Failed to save tag';
  } finally {
    tagSubmitting.value = false;
  }
}

async function removeTag(tag: Tag) {
  if (
    !confirm(`Delete tag "${tag.name}"? It will be removed from all tasks.`)
  ) {
    return;
  }

  try {
    await deleteTag(tag.id);
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Failed to delete tag');
  }
}
</script>

<style scoped>
.tags-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.btn-primary {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.tags-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tag-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
}

.tag-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tag-color-badge {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.1);
}

.tag-name {
  font-weight: 600;
  font-size: 15px;
}

.tag-color-code {
  color: #999;
  font-size: 12px;
  font-family: monospace;
}

.tag-actions {
  display: flex;
  gap: 12px;
}

.btn-link {
  background: none;
  border: none;
  color: #007bff;
  cursor: pointer;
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

.form-group input[type='text'] {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.color-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.color-picker-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.color-input {
  flex: 1;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: monospace;
}

.color-native-wrapper {
  display: flex;
  align-items: center;
  gap: 6px;
}

.color-native {
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
}

.color-native-label {
  font-size: 12px;
  color: #666;
}

.btn-reset-color {
  padding: 6px 12px;
  background: #e9ecef;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.btn-reset-color:hover {
  background: #dee2e6;
}

.color-presets {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 6px;
}

.color-preset {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 4px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.1s;
}

.color-preset:hover {
  transform: scale(1.1);
}

.color-preset.active {
  border-color: #007bff;
  box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.3);
}

.color-preview {
  padding: 12px 16px;
  border-radius: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.contrast-hint {
  font-size: 11px;
  opacity: 0.8;
}

.color-error {
  color: #dc3545;
  font-size: 12px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
