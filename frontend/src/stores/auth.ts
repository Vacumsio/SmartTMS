import { defineStore } from 'pinia';
import { api } from '../api/client';

interface User {
  id: string;
  email: string;
  name: string;
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('api_token') || null,
    user: null as User | null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
  },

  actions: {
    setToken(token: string) {
      this.token = token;
      localStorage.setItem('api_token', token);
    },

    clearToken() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('api_token');
    },

    async fetchUser() {
      if (!this.token) return;
      try {
        this.user = await api.get<User>('/auth/me');
      } catch {
        this.clearToken();
      }
    },
  },
});
