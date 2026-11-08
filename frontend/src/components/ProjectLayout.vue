<template>
  <div class="project-layout">
    <div class="project-nav">
      <router-link :to="{ name: 'Dashboard' }">Dashboard</router-link>
      <router-link :to="{ name: 'Board' }">Board</router-link>
      <router-link :to="{ name: 'Sprints' }">Sprints</router-link>
      <router-link :to="{ name: 'TestManagement' }">Tests</router-link>
      <router-link :to="{ name: 'TestRuns' }">Test Runs</router-link>
      <router-link :to="{ name: 'Traceability' }">Traceability</router-link>
      <router-link :to="{ name: 'Tags' }">Tags</router-link>
      <router-link :to="{ name: 'AuditLogs' }">Audit Log</router-link>
      <router-link :to="{ name: 'Integrations' }">Integrations</router-link>
      <router-link :to="{ name: 'ProjectMembers' }">Members</router-link>
    </div>

    <div class="project-content">
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts"></script>

<style scoped>
.project-layout {
  width: 100%;
}

.project-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 16px;
}

.project-nav a {
  text-decoration: none;
  color: #666;
  padding: 4px 8px;
  border-radius: 4px;
}

.project-nav a:hover {
  background: #f1f3f5;
  color: #333;
}

.project-nav a.router-link-active {
  color: #007bff;
  font-weight: 600;
  background: #eef6ff;
}
</style>
