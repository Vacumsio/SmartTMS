-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "embedding" vector(768);

-- CreateIndex
CREATE INDEX "idx_tasks_embedding_hnsw" ON "tasks" USING hnsw ("embedding" vector_cosine_ops);

-- AlterTable
ALTER TABLE "test_cases" ADD COLUMN     "embedding" vector(768);

-- CreateIndex
CREATE INDEX "idx_test_cases_embedding_hnsw" ON "test_cases" USING hnsw ("embedding" vector_cosine_ops);