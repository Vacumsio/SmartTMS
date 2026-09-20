<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <h3>Project Created!</h3>
      <p><strong>Project:</strong> {{ project.name }} ({{ project.key }})</p>
      <p class="warning">
        Save this CI inbound token now. It will not be shown again!
      </p>
      <div class="token-box">{{ project.inboundToken }}</div>
      <button class="btn-copy" @click="copyToken">
        {{ copied ? 'Copied!' : 'Copy Token' }}
      </button>
      <div class="modal-actions">
        <button @click="$emit('close')">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { Project } from '../types';

const props = defineProps<{ project: Project }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const copied = ref(false);

async function copyToken() {
  try {
    await navigator.clipboard.writeText(props.project.inboundToken!);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = props.project.inboundToken!;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  width: 500px;
}

.warning {
  color: #dc3545;
  font-weight: 600;
}

.token-box {
  background: #f8f9fa;
  padding: 12px;
  border-radius: 4px;
  font-family: monospace;
  word-break: break-all;
  margin: 16px 0;
  border: 1px solid #e0e0e0;
}

.btn-copy {
  padding: 8px 16px;
  cursor: pointer;
  margin-bottom: 16px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
