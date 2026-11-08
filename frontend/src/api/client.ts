import { useNotification } from '../composables/useNotification';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

// Получаем singleton экземпляр уведомлений
const { show: showToast } = useNotification();

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const token = localStorage.getItem('api_token');

  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(!isFormData && { 'Content-Type': 'application/json' }),
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;

  if (options.body) {
    if (isFormData) {
      body = options.body as FormData;
    } else {
      body = JSON.stringify(options.body);
    }
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body,
    });

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ message: 'Request failed' }));

      const errorMessage = errorData.message || `HTTP ${response.status}`;

      // АВТОМАТИЧЕСКИЙ ТОСТ ПРИ ОШИБКЕ СЕРВЕРА
      showToast(errorMessage, 'error');

      throw new Error(errorMessage);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return response.json();
    }

    return (await response.text()) as unknown as T;
  } catch (e: unknown) {
    // Если ошибка уже была выброшена выше (network error), показываем её тоже
    if (e instanceof TypeError) {
      showToast('Network error: Cannot connect to server', 'error');
    }
    throw e;
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
