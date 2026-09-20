<template>
  <div class="token-page">
    <div class="token-card">
      <h1>SmartTMS</h1>
      <p>Enter your API token to continue</p>
      <form @submit.prevent="submit">
        <input v-model="token" type="password" placeholder="st_..." required />
        <button type="submit" :disabled="loading">
          {{ loading ? 'Validating...' : 'Login' }}
        </button>
      </form>
      <p v-if="error" class="error">{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
const router = useRouter();

const token = ref('');
const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';

  try {
    authStore.setToken(token.value);
    await authStore.fetchUser();

    if (authStore.user) {
      router.push({ name: 'Projects' });
    } else {
      throw new Error('Invalid token');
    }
  } catch (e: any) {
    authStore.clearToken();
    error.value = e.message || 'Invalid token';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.token-page {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background: #f5f5f5;
}

.token-card {
  background: #fff;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  text-align: center;
  width: 400px;
}

.token-card h1 {
  margin-bottom: 10px;
}

.token-card p {
  color: #666;
  margin-bottom: 20px;
}

.token-card input {
  width: 100%;
  padding: 10px;
  margin-bottom: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.token-card button {
  width: 100%;
  padding: 10px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.token-card button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.error {
  color: #dc3545;
  margin-top: 10px;
}
</style>
