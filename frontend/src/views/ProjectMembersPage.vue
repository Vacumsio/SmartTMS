<template>
  <div>
    <div class="members-header">
      <h2>Project Members</h2>
      <div v-if="canManage" class="add-member-form">
        <input
          v-model="newMemberUserId"
          placeholder="User ID"
          class="input-small"
        />
        <select v-model="newMemberRole" class="input-small">
          <option value="viewer">Viewer</option>
          <option value="member">Member</option>
          <option value="owner">Owner</option>
        </select>
        <button
          class="btn-primary"
          @click="addNewMember"
          :disabled="!newMemberUserId"
        >
          Add Member
        </button>
      </div>
    </div>

    <div class="my-role">
      Your role: <strong>{{ myRole }}</strong>
    </div>

    <LoadingState v-if="loading" text="Loading data..." />
    <div v-else-if="error" class="error">{{ error }}</div>

    <table v-else class="members-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th v-if="canManage">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="member in members" :key="member.id">
          <td>{{ member.user.name }}</td>
          <td>{{ member.user.email }}</td>
          <td>
            <select
              v-if="canManage && member.userId !== currentUserId"
              :value="member.role"
              @change="
                changeRole(
                  member.userId,
                  ($event.target as HTMLSelectElement).value as ProjectRole,
                )
              "
              class="role-select"
            >
              <option value="viewer">Viewer</option>
              <option value="member">Member</option>
              <option value="owner">Owner</option>
            </select>
            <span v-else class="role-badge" :class="member.role">
              {{ member.role }}
            </span>
          </td>
          <td v-if="canManage">
            <button
              v-if="member.userId !== currentUserId"
              class="btn-link danger"
              @click="removeUser(member.userId)"
            >
              Remove
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useProjectMembers } from '../composables/useProjectMembers';
import type { ProjectRole } from '../types';

const route = useRoute();
const authStore = useAuthStore();

const projectId = computed(() => route.params.projectId as string);
const currentUserId = computed(() => authStore.user?.id || '');

const {
  members,
  loading,
  error,
  myRole,
  canManage,
  fetchMembers,
  addMember,
  updateMemberRole,
  removeMember,
} = useProjectMembers(projectId.value);

const newMemberUserId = ref('');
const newMemberRole = ref<ProjectRole>('member');

onMounted(() => {
  fetchMembers();
});

async function addNewMember() {
  if (!newMemberUserId.value) return;

  try {
    await addMember(newMemberUserId.value, newMemberRole.value);
    newMemberUserId.value = '';
    newMemberRole.value = 'member';
  } catch (e: any) {
    console.error('Add member failed', e);
  }
}

async function changeRole(userId: string, role: ProjectRole) {
  try {
    await updateMemberRole(userId, role);
  } catch (e: any) {
    console.error('Change role failed', e);
  }
}

async function removeUser(userId: string) {
  if (!confirm('Remove this member from the project?')) return;

  try {
    await removeMember(userId);
  } catch (e: any) {
    console.error('Remove user failed', e);
  }
}
</script>

<style scoped>
.members-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.add-member-form {
  display: flex;
  gap: 8px;
  align-items: center;
}

.input-small {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.btn-primary {
  padding: 6px 12px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-primary:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.my-role {
  margin-bottom: 16px;
  color: #666;
}

.members-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
}

.members-table th,
.members-table td {
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  text-align: left;
}

.members-table th {
  background: #f8f9fa;
}

.role-select {
  padding: 4px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.role-badge {
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 12px;
  text-transform: uppercase;
}

.role-badge.viewer {
  background: #e9ecef;
  color: #666;
}

.role-badge.member {
  background: #e7f1ff;
  color: #007bff;
}

.role-badge.owner {
  background: #fff3cd;
  color: #856404;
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

.error {
  color: #dc3545;
}
</style>
