import { ref } from 'vue';

// Singleton state — одна общая реактивная переменная на всё приложение
const toasts = ref<
  { id: number; message: string; type: 'error' | 'success' | 'info' }[]
>([]);
let nextId = 0;

export function useNotification() {
  const show = (
    message: string,
    type: 'error' | 'success' | 'info' = 'info',
  ) => {
    const id = ++nextId;
    toasts.value.push({ id, message, type });

    // Автоскрытие через 5 секунд
    setTimeout(() => {
      dismiss(id);
    }, 5000);
  };

  const dismiss = (id: number) => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  };

  return {
    toasts,
    show,
    dismiss,
  };
}
