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
            <div class="color-picker">
              <input
                v-model="tagForm.color"
                type="text"
                placeholder="#ff5733"
                pattern="^#[0-9a-fA-F]{6}$"
              />
              <div class="color-presets">
                <button
                  v-for="color in colorPresets"
                  :key="color"
                  type="button"
                  class="color-preset"
                  :style="{ backgroundColor: color }"
                  @click="tagForm.color = color"
                ></button>
              </div>
            </div>
            <div
              v-if="tagForm.color"
              class="color-preview"
              :style="{ backgroundColor: tagForm.color }"
            >
              Preview
            </div>
          </div>

          <div v-if="tagFormError" class="error">{{ tagFormError }}</div>

          <div class="modal-actions">
            <button type="button" @click="closeModal">Cancel</button>
            <button type="submit" :disabled="tagSubmitting">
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
  '#ff6b6b',
  '#ffa500',
  '#ffd93d',
  '#6bcb77',
  '#4d96ff',
  '#9b59b6',
  '#e84393',
  '#95a5a6',
];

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
  } catch (e: any) {
    tagFormError.value = e.message;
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
  } catch (e: any) {
    alert(e.message);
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

.form-group input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.color-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.color-presets {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.color-preset {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 2px solid transparent;
  cursor: pointer;
}

.color-preset:hover {
  border-color: #007bff;
}

.color-preview {
  padding: 8px 16px;
  border-radius: 4px;
  color: #fff;
  text-align: center;
  font-size: 13px;
  margin-top: 8px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
