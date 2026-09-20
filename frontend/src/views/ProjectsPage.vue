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
      <div
        v-for="project in projects"
        :key="project.id"
        class="project-card"
        @click="openProject(project)"
      >
        <h3>{{ project.name }}</h3>
        <span class="project-key">{{ project.key }}</span>
        <p>{{ project.description || 'No description' }}</p>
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useProjects } from '../composables/useProjects';
import CreateProjectModal from '../components/CreateProjectModal.vue';
import InboundTokenModal from '../components/InboundTokenModal.vue';
import type { Project } from '../types';

const { projects, loading, error, fetchProjects, createProject } =
  useProjects();
const router = useRouter();

const showCreateModal = ref(false);
const createdProject = ref<Project | null>(null);

onMounted(() => {
  fetchProjects();
});

function openProject(project: Project) {
  router.push({ name: 'Board', params: { projectId: project.id } });
}

function onProjectCreated(project: Project) {
  showCreateModal.value = false;
  createdProject.value = project;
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
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.project-card {
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.project-card:hover {
  border-color: #007bff;
}

.project-key {
  font-size: 12px;
  color: #666;
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 3px;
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
