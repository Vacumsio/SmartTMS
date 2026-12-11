/* eslint-disable */
// Диагностика эмбеддингов: какие записи имеют векторы, и как считается близость.
// Использование (из папки backend):
//   npx ts-node scripts/check-embeddings.ts "Create auth" "Make auth great again"
// Если аргументы не переданы — просто печатает сводку по таблице TestCase.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Тот же mock-алгоритм, что и в src/ai/ai.service.ts (generateMockEmbedding).
// Если подключите реальный провайдер (Ollama) — синхронизируйте этот код или
// удалите скрипт, он нужен только до перехода на реальную модель.
function generateMockEmbedding(text: string): number[] {
  const normalized = text.toLowerCase().trim();
  const words = normalized.split(/\s+/);
  const vector = new Array(768).fill(0);
  for (const word of words) {
    let wordHash = 0;
    for (let i = 0; i < word.length; i++) {
      wordHash = (wordHash << 5) - wordHash + word.charCodeAt(i);
      wordHash |= 0;
    }
    const pos1 = Math.abs(wordHash) % 768;
    const pos2 = Math.abs(wordHash * 3) % 768;
    vector[pos1] += 1;
    vector[pos2] += 0.5;
  }
  const magnitude = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1;
  return vector.map((v) => v / magnitude);
}

async function main() {
  const title = process.argv[2];
  const description = process.argv[3] ?? '';

  // 1. Сводка: у каких тест-кейсов есть эмбеддинги
  const cases = await prisma.$queryRaw<
    Array<{
      id: string;
      title: string;
      has_embedding: boolean;
    }>
  >`
    SELECT tc.id, tc.title, (tc.embedding IS NOT NULL) AS has_embedding
    FROM "TestCase" tc
    ORDER BY tc."createdAt" DESC
    LIMIT 50
  `;
  console.log('=== TestCases ===');
  for (const c of cases) {
    console.log(`${c.has_embedding ? '[vec]' : '[NONE]'} ${c.title} (${c.id})`);
  }
  const missing = cases.filter((c) => !c.has_embedding).length;
  console.log(`Всего показано: ${cases.length}, без эмбеддинга: ${missing}`);
  if (missing > 0) {
    console.log(
      '=> Записи без эмбеддинга НЕВИДИМЫ для suggestions. Прогоните: npx ts-node scripts/populate-vectors.ts',
    );
  }

  // 2. Сводка по задачам
  const tasks = await prisma.$queryRaw<
    Array<{
      id: string;
      title: string;
      has_embedding: boolean;
    }>
  >`
    SELECT t.id, t.title, (t.embedding IS NOT NULL) AS has_embedding
    FROM "Task" t
    ORDER BY t."createdAt" DESC
    LIMIT 50
  `;
  console.log('\n=== Tasks ===');
  for (const t of tasks) {
    console.log(`${t.has_embedding ? '[vec]' : '[NONE]'} ${t.title} (${t.id})`);
  }

  // 3. Если передан текст задачи — показать живой топ-5, как его видит бэкенд
  if (title) {
    const text = `${title}\n${description}`.trim();
    const vec = generateMockEmbedding(text);
    const vecStr = `[${vec.join(',')}]`;
    console.log(`\n=== Топ-5 для "${text.replace(/\n/g, ' | ')}" ===`);
    const results = await prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        score: number;
      }>
    >`
      SELECT tc.id, tc.title,
             1 - (tc.embedding <=> ${vecStr}::vector) AS score
      FROM "TestCase" tc
      WHERE tc.embedding IS NOT NULL
      ORDER BY tc.embedding <=> ${vecStr}::vector
      LIMIT 5
    `;
    for (const r of results) {
      console.log(`${(Number(r.score) * 100).toFixed(1)}%  ${r.title}`);
    }
    if (results.length === 0) {
      console.log('Пусто: ни у одного тест-кейса нет эмбеддинга.');
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
