import { ref } from 'vue';
import { api } from '../api/client';
import type { Task, TaskStatus } from '../types';

export function useTasks(projectId: string) {
  const tasks = ref<Task[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchTasks() {
    loading.value = true;
    error.value = null;
    try {
      tasks.value = await api.get<Task[]>(`/projects/${projectId}/tasks`);
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function moveTask(
    taskId: string,
    status: TaskStatus,
    sortOrder: number,
  ) {
    const originalTasks = [...tasks.value];
    const taskIndex = tasks.value.findIndex((t) => t.id === taskId);
    if (taskIndex === -1) return;

    const task = tasks.value[taskIndex];
    task.status = status;
    task.sortOrder = sortOrder;

    try {
      await api.patch(`/projects/${projectId}/tasks/${taskId}/move`, {
        status,
        sortOrder,
      });
    } catch (e: any) {
      tasks.value = originalTasks;
      throw e;
    }
  }

  return { tasks, loading, error, fetchTasks, moveTask };
}
