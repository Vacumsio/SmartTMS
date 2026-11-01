import { ref } from 'vue';
import { api } from '../api/client';
import type { Project } from '../types';

export function useProjects() {
  const projects = ref<Project[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchProjects() {
    loading.value = true;
    error.value = null;

    try {
      projects.value = await api.get<Project[]>('/projects');
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function createProject(data: {
    name: string;
    key?: string;
    description?: string;
  }) {
    error.value = null;

    try {
      const project = await api.post<Project>('/projects', data);
      projects.value.unshift(project);
      return project;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateProject(
    projectId: string,
    data: {
      name?: string;
      description?: string;
    },
  ) {
    error.value = null;

    try {
      const updated = await api.patch<Project>(`/projects/${projectId}`, data);
      await fetchProjects();
      return updated;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteProject(projectId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}`);
      projects.value = projects.value.filter((p) => p.id !== projectId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
  };
}
