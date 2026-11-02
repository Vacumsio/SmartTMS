import { ref } from 'vue';
import { api } from '../api/client';
import type { Task, TaskPriority, TaskStatus, TaskType } from '../types';

export interface CreateTaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  taskType?: TaskType;
  parentId?: string;
  sprintId?: string;
  sortOrder?: number;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  taskType?: TaskType;
  parentId?: string | null;
  sprintId?: string | null;
  sortOrder?: number;
}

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

  async function createTask(data: CreateTaskPayload) {
    error.value = null;

    try {
      const task = await api.post<Task>(`/projects/${projectId}/tasks`, data);
      await fetchTasks();
      return task;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateTask(taskId: string, data: UpdateTaskPayload) {
    error.value = null;

    try {
      const task = await api.patch<Task>(
        `/projects/${projectId}/tasks/${taskId}`,
        data,
      );
      await fetchTasks();
      return task;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function deleteTask(taskId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/tasks/${taskId}`);
      tasks.value = tasks.value.filter((task) => task.id !== taskId);
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function moveTask(
    taskId: string,
    status: TaskStatus,
    sortOrder: number,
  ) {
    const originalTasks = tasks.value.map((task) => ({ ...task }));
    const taskIndex = tasks.value.findIndex((t) => t.id === taskId);

    if (taskIndex === -1) return;

    tasks.value[taskIndex].status = status;
    tasks.value[taskIndex].sortOrder = sortOrder;

    try {
      await api.patch(`/projects/${projectId}/tasks/${taskId}/move`, {
        status,
        sortOrder,
      });
    } catch (e: any) {
      tasks.value = originalTasks;
      error.value = e.message;
      throw e;
    }
  }

  async function addToSprint(taskId: string, sprintId: string) {
    error.value = null;

    try {
      const task = await api.post<Task>(
        `/projects/${projectId}/tasks/${taskId}/sprint`,
        { sprintId },
      );
      await fetchTasks();
      return task;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function removeFromSprint(taskId: string) {
    error.value = null;

    try {
      const task = await api.delete<Task>(
        `/projects/${projectId}/tasks/${taskId}/sprint`,
      );
      await fetchTasks();
      return task;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    tasks,
    loading,
    error,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    addToSprint,
    removeFromSprint,
  };
}
