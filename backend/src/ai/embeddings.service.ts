import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const MOCK_DIM = 768;

/**
 * Провайдер эмбеддингов. Два режима:
 *
 * 1. Реальная модель через Ollama (рекомендуется):
 *    EMBEDDING_PROVIDER=ollama
 *    OLLAMA_BASE_URL=http://localhost:11434
 *    OLLAMA_EMBED_MODEL=nomic-embed-text   (768 измерений)
 *
 * 2. Mock (по умолчанию, если провайдер не задан или Ollama недоступна):
 *    детерминированный псевдо-вектор по хешу слов. Работает без сети,
 *    но семантики не понимает — близки только тексты с общими словами.
 *
 * Размерность вектора всегда 768 (колонка vector(768) в БД). Если смените
 * модель на другую размерность — потребуется миграция схемы.
 */
@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private provider: 'mock' | 'ollama';
  private readonly baseUrl: string;
  private readonly model: string;
  /** Кэш последних запросов, чтобы не гонять один и тот же текст в Ollama. */
  private readonly cache = new Map<string, number[]>();

  constructor(private readonly config: ConfigService) {
    this.provider =
      this.config.get<string>('EMBEDDING_PROVIDER') === 'ollama'
        ? 'ollama'
        : 'mock';
    this.baseUrl = (this.config.get<string>('OLLAMA_BASE_URL') ?? '').replace(
      /\/+$/,
      '',
    );
    this.model =
      this.config.get<string>('OLLAMA_EMBED_MODEL') ?? 'nomic-embed-text';

    if (this.provider === 'ollama') {
      this.logger.log(
        `Embeddings provider: ollama (${this.baseUrl}, model=${this.model})`,
      );
    } else {
      this.logger.log('Embeddings provider: mock (hash-based)');
    }
  }

  /** Текущий активный провайдер (для диагностики). */
  get activeProvider(): 'mock' | 'ollama' {
    return this.provider;
  }

  async embed(text: string): Promise<number[]> {
    const normalized = text.trim();
    const cached = this.cache.get(normalized);
    if (cached) return cached;

    let vector: number[];
    if (this.provider === 'ollama') {
      try {
        vector = await this.embedViaOllama(normalized);
      } catch (e) {
        this.logger.warn(
          `Ollama недоступна (${(e as Error).message}), fallback на mock-эмбеддинг. ` +
            'Проверьте: ollama serve / EMBEDDING_PROVIDER=ollama',
        );
        vector = this.mockEmbedding(normalized);
      }
    } else {
      vector = this.mockEmbedding(normalized);
    }

    // Небольшой LRU-подобный кэш
    if (this.cache.size > 500) this.cache.clear();
    this.cache.set(normalized, vector);
    return vector;
  }

  private async embedViaOllama(text: string): Promise<number[]> {
    const url = `${this.baseUrl || 'http://localhost:11434'}/api/embed`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, input: text }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }
      const json = (await res.json()) as { embeddings?: number[][] };
      const vec = json.embeddings?.[0];
      if (!Array.isArray(vec) || vec.length === 0) {
        throw new Error('Пустой ответ embeddings от Ollama');
      }
      if (vec.length !== MOCK_DIM) {
        this.logger.warn(
          `Модель '${this.model}' даёт ${vec.length} измерений, а колонка в БД — vector(${MOCK_DIM}). ` +
            'Используйте nomic-embed-text или сделайте миграцию размерности.',
        );
      }
      return vec;
    } finally {
      clearTimeout(timer);
    }
  }

  /** Тот же алгоритм, что был в AiService до подключения реальных моделей. */
  private mockEmbedding(text: string): number[] {
    const words = text
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);
    const vector = new Array(MOCK_DIM).fill(0);

    for (let i = 0; i < words.length; i++) {
      const wordHash = this.hashCode(words[i]);
      const pos1 = Math.abs(wordHash) % MOCK_DIM;
      const pos2 = Math.abs(wordHash * 3) % MOCK_DIM;

      vector[pos1] += 1.0 / words.length;
      vector[pos2] -= 0.5 / words.length;
    }

    const result: number[] = vector.map((v) => Number(v));
    return result;
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash;
  }
}
