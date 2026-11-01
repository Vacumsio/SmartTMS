import { ref, computed, watch } from 'vue';
import { api } from '../api/client';
import { useAuthStore } from '../stores/auth';
import type { ProjectMember, ProjectRole } from '../types';

const ROLE_ORDER: Record<ProjectRole, number> = {
  viewer: 0,
  member: 1,
  owner: 2,
};

export function useProjectMembers(projectId: string) {
  const members = ref<ProjectMember[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const authStore = useAuthStore();

  const myMembership = computed(() => {
    if (!authStore.user) return undefined;
    return members.value.find((m) => m.userId === authStore.user!.id);
  });

  const myRole = computed<ProjectRole>(
    () => myMembership.value?.role ?? 'viewer',
  );

  const canView = computed(() => ROLE_ORDER[myRole.value] >= 0);
  const canEdit = computed(
    () => ROLE_ORDER[myRole.value] >= ROLE_ORDER['member'],
  );
  const canManage = computed(() => myRole.value === 'owner');

  async function fetchMembers() {
    loading.value = true;
    error.value = null;

    try {
      members.value = await api.get<ProjectMember[]>(
        `/projects/${projectId}/members`,
      );
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  async function addMember(userId: string, role: ProjectRole) {
    error.value = null;

    try {
      const member = await api.post<ProjectMember>(
        `/projects/${projectId}/members`,
        { userId, role },
      );
      await fetchMembers();
      return member;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function updateMemberRole(userId: string, role: ProjectRole) {
    error.value = null;

    try {
      const member = await api.patch<ProjectMember>(
        `/projects/${projectId}/members/${userId}`,
        { role },
      );
      await fetchMembers();
      return member;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  async function removeMember(userId: string) {
    error.value = null;

    try {
      await api.delete(`/projects/${projectId}/members/${userId}`);
      await fetchMembers();
    } catch (e: any) {
      error.value = e.message;
      throw e;
    }
  }

  return {
    members,
    loading,
    error,
    myRole,
    canView,
    canEdit,
    canManage,
    fetchMembers,
    addMember,
    updateMemberRole,
    removeMember,
  };
}
