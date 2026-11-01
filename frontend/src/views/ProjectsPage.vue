<template>
  <div>
    <div class="projects-header">
      <h2>Projects</h2>
      <button class="btn-primary" @click="showCreateModal = true">
        Create Project
      </button>
    </div>

    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else class="projects-list">
      <div v-for="project in projects" :key="project.id" class="project-card">
        <div class="project-main" @click="openProject(project)">
          <h3>{{ project.name }}</h3>
          <span class="project-key">{{ project.key }}</span>
          <p>{{ project.description || 'No description' }}</p>
        </div>

        <div class="project-actions">
          <button class="btn-link" @click.stop="openEditModal(project)">
            Edit
          </button>
          <button class="btn-link danger" @click.stop="removeProject(project)">
            Delete
          </button>
        </div>
      </div>

      <div v-if="projects.length === 0" class="empty-state">
        No projects yet. Create your first project!
      </div>
    </div>

    <CreateProjectModal
      v-if="showCreateModal"
      @close="showCreateModal = false"
      @created="onProjectCreated"
    />

    <InboundTokenModal
      v-if="createdProject?.inboundToken"
      :project="createdProject"
      @close="createdProject = null"
    />

    <EditProjectModal
      v-if="editingProject"
      :project="editingProject"
      @close="editingProject = null"
      @saved="onProjectEdited"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useProjects } from '../composables/useProjects';
import CreateProjectModal from '../components/CreateProjectModal.vue';
import InboundTokenModal from '../components/InboundTokenModal.vue';
import EditProjectModal from '../components/EditProjectModal.vue';
import type { Project } from '../types';

const { projects, loading, error, fetchProjects, deleteProject } =
  useProjects();

const router = useRouter();

const showCreateModal = ref(false);
const createdProject = ref<Project | null>(null);
const editingProject = ref<Project | null>(null);

onMounted(() => {
  fetchProjects();
});

function openProject(project: Project) {
  router.push({ name: 'Board', params: { projectId: project.id } });
}

async function onProjectCreated(project: Project) {
  showCreateModal.value = false;
  createdProject.value = project;
  await fetchProjects();
}

function openEditModal(project: Project) {
  editingProject.value = project;
}

async function onProjectEdited() {
  editingProject.value = null;
  await fetchProjects();
}

async function removeProject(project: Project) {
  if (
    !confirm(
      `Delete project "${project.name}"? This will delete related tasks, tests and runs.`,
    )
  ) {
    return;
  }

  try {
    await deleteProject(project.id);
  } catch (e: any) {
    alert(e.message);
  }
}
</script>

<style scoped>
.projects-header {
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

.btn-primary:hover {
  background: #0056b3;
}

.projects-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.project-card {
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  transition: border-color 0.2s;
  background: #fff;
}

.project-card:hover {
  border-color: #007bff;
}

.project-main {
  cursor: pointer;
}

.project-key {
  font-size: 12px;
  color: #666;
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 3px;
}

.project-actions {
  display: flex;
  gap: 12px;
  margin-top: 12px;
  border-top: 1px solid #eee;
  padding-top: 12px;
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

.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  color: #666;
  padding: 40px;
}

.loading {
  color: #666;
}

.error {
  color: #dc3545;
}
</style>
