import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

export interface SuggestionResult {
  testCaseId: string;
  title: string;
  similarityScore: number; // От 0 до 1 (1 = идентичны)
}

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Генерирует псевдо-эмбеддинг на основе текста.
   * В реальном проекте здесь должен быть вызов LLM API (OpenAI/Ollama).
   * Для демо используем простой хеш от слов, чтобы показать работу kNN.
   */
  private generateMockEmbedding(text: string): number[] {
    const words = text
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);
    const vector = new Array(768).fill(0);

    // Простой алгоритм: каждое слово влияет на определенные позиции вектора
    for (let i = 0; i < words.length; i++) {
      const wordHash = this.hashCode(words[i]);
      // Распределяем влияние слова по вектору
      const pos1 = Math.abs(wordHash) % 768;
      const pos2 = Math.abs(wordHash * 3) % 768;

      vector[pos1] += 1.0 / words.length;
      vector[pos2] -= 0.5 / words.length;
    }

    return vector;
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0; // Convert to 32bit integer
    }
    return hash;
  }

  /**
   * Находит наиболее похожие тест-кейсы для заданной задачи.
   */
  async findSimilarTestCases(
    projectId: string,
    taskId: string,
    limit = 5,
  ): Promise<SuggestionResult[]> {
    // 1. Получаем текст задачи
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { title: true, description: true },
    });

    if (!task) {
      throw new Error('Task not found');
    }

    const taskText = `${task.title} ${task.description || ''}`;

    // 2. Генерируем эмбеддинг для задачи
    const taskVector = this.generateMockEmbedding(taskText);
    const vectorString = `[${taskVector.join(',')}]`;

    // 3. Ищем ближайшие тест-кейсы в той же таблице
    // ВАЖНО: Приводим параметры к нужным типам (::uuid), так как Prisma передает их как text/string
    const results = await this.prisma.$queryRaw<
      Array<{ id: string; title: string; distance: number }>
    >`
      SELECT 
        tc.id, 
        tc.title, 
        tc.embedding <=> ${vectorString}::vector AS distance
      FROM test_cases tc
      WHERE tc.project_id = ${projectId}::uuid
        AND tc.embedding IS NOT NULL
      ORDER BY tc.embedding <=> ${vectorString}::vector ASC
      LIMIT ${limit};
    `;

    // 4. Преобразуем расстояние в оценку сходства (0..1)
    return results.map((row) => ({
      testCaseId: row.id,
      title: row.title,
      similarityScore: Math.max(0, 1 - row.distance),
    }));
  }

  /**
   * Пересчитывает и сохраняет эмбеддинг для тест-кейса по его тексту.
   * Prisma не умеет работать с Unsupported("vector") типами через обычный API,
   * поэтому используем Raw SQL. Вызывается из TestCasesService при
   * создании/обновлении, чтобы кейс сразу участвовал в kNN-выборке.
   */
  async updateTestCaseEmbedding(
    testCaseId: string,
    title: string,
    description?: string | null,
  ): Promise<void> {
    const text = `${title} ${description || ''}`;
    const vecStr = `[${this.generateMockEmbedding(text).join(',')}]`;

    await this.prisma.$executeRaw`
      UPDATE test_cases
      SET embedding = ${vecStr}::vector
      WHERE id = ${testCaseId}::uuid
    `;
  }

  /**
   * Пересчитывает и сохраняет эмбеддинг для задачи по ее тексту.
   * Нужен, чтобы рекомендации в форме редактирования задачи
   * учитывали актуальные название и описание.
   */
  async updateTaskEmbedding(
    taskId: string,
    title: string,
    description?: string | null,
  ): Promise<void> {
    const text = `${title} ${description || ''}`;
    const vecStr = `[${this.generateMockEmbedding(text).join(',')}]`;

    await this.prisma.$executeRaw`
      UPDATE tasks
      SET embedding = ${vecStr}::vector
      WHERE id = ${taskId}::uuid
    `;
  }

  /**
   * Метод для заполнения эмбеддингами существующих данных (для демо).
   * Использует Raw SQL для обхода ограничений Prisma на Unsupported типы.
   */
  async populateExistingEmbeddings(projectId?: string) {
    console.log(
      `Starting vector population... Project filter: ${projectId || 'ALL'}`,
    );

    // --- Шаг 1: Обновление Test Cases ---

    // Находим ID всех тест-кейсов без эмбеддинга
    const emptyTestCaseIdsQuery = projectId
      ? `SELECT id, title, description FROM test_cases WHERE project_id = '${projectId}' AND embedding IS NULL`
      : `SELECT id, title, description FROM test_cases WHERE embedding IS NULL`;

    const emptyTestCases = await this.prisma.$queryRawUnsafe<
      Array<{ id: string; title: string; description: string | null }>
    >(emptyTestCaseIdsQuery);

    console.log(
      `Found ${emptyTestCases.length} test cases without embeddings.`,
    );

    for (const tc of emptyTestCases) {
      const text = `${tc.title} ${tc.description || ''}`;
      const vec = this.generateMockEmbedding(text);
      const vecStr = `[${vec.join(',')}]`;

      await this.prisma.$executeRaw`
        UPDATE test_cases 
        SET embedding = ${vecStr}::vector 
        WHERE id = ${tc.id}::uuid
      `;
    }

    // --- Шаг 2: Обновление Tasks ---

    const emptyTaskIdsQuery = projectId
      ? `SELECT id, title, description FROM tasks WHERE project_id = '${projectId}' AND embedding IS NULL`
      : `SELECT id, title, description FROM tasks WHERE embedding IS NULL`;

    const emptyTasks =
      await this.prisma.$queryRawUnsafe<
        Array<{ id: string; title: string; description: string | null }>
      >(emptyTaskIdsQuery);

    console.log(`Found ${emptyTasks.length} tasks without embeddings.`);

    for (const t of emptyTasks) {
      const text = `${t.title} ${t.description || ''}`;
      const vec = this.generateMockEmbedding(text);
      const vecStr = `[${vec.join(',')}]`;

      await this.prisma.$executeRaw`
        UPDATE tasks 
        SET embedding = ${vecStr}::vector 
        WHERE id = ${t.id}::uuid
      `;
    }

    console.log('Vectors populated successfully.');
  }
}
