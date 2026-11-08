<template>
  <div class="toast-container">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="[`toast-${toast.type}`]"
        @click="dismiss(toast.id)"
      >
        <span class="toast-message">{{ toast.message }}</span>
        <button class="toast-close">×</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { useNotification } from '../composables/useNotification';

const { toasts, dismiss } = useNotification();
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 70px; /* Ниже хедера */
  right: 20px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none; /* Чтобы клики проходили сквозь пустые области */
}

.toast {
  pointer-events: auto;
  min-width: 250px;
  max-width: 400px;
  padding: 12px 16px;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  font-size: 14px;
  animation: slideIn 0.3s ease-out forwards;
}

.toast-error {
  background: #dc3545;
  color: white;
}

.toast-success {
  background: #28a745;
  color: white;
}

.toast-info {
  background: #17a2b8;
  color: white;
}

.toast-close {
  background: none;
  border: none;
  color: inherit;
  opacity: 0.7;
  margin-left: 10px;
  cursor: pointer;
  font-size: 18px;
}

/* Анимации TransitionGroup */
.toast-enter-active {
  transition: all 0.3s ease;
}
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateX(30px);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}
</style>
