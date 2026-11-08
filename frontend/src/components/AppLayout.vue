<template>
  <div class="app-layout">
    <!-- Глобальные тосты -->
    <ToastContainer />

    <header class="header">
      <div class="header-left">
        <h1>SmartTMS</h1>
      </div>
      <nav class="nav">
        <router-link to="/projects">Projects</router-link>
      </nav>
      <div class="header-right">
        <NotificationBell />
        <span v-if="authStore.user">{{ authStore.user.email }}</span>
        <span v-else class="loading-user">Loading...</span>
        <button @click="logout">Logout</button>
      </div>
    </header>
    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import NotificationBell from './NotificationBell.vue';
import ToastContainer from './ToastContainer.vue';

const authStore = useAuthStore();
const router = useRouter();

onMounted(async () => {
  if (authStore.token && !authStore.user) {
    await authStore.fetchUser();
  }
});

function logout() {
  authStore.clearToken();
  router.push({ name: 'Token' });
}
</script>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 60px;
  border-bottom: 1px solid #e0e0e0;
  background: #fff;
  z-index: 100; /* Чтобы хедер был над тостами, если нужно, или наоборот */
}

.header-left h1 {
  margin: 0;
  font-size: 20px;
}

.nav {
  display: flex;
  gap: 20px;
}

.nav a {
  text-decoration: none;
  color: #333;
}

.nav a.router-link-active {
  font-weight: bold;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.loading-user {
  color: #999;
  font-size: 13px;
}

.main {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
</style>
