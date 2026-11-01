-- CreateEnum
CREATE TYPE "task_type" AS ENUM ('epic', 'story', 'task', 'subtask');

-- CreateEnum
CREATE TYPE "task_link_type" AS ENUM ('blocks', 'relates_to', 'duplicates', 'depends_on');

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "parent_id" UUID,
ADD COLUMN     "task_type" "task_type" NOT NULL DEFAULT 'task';

-- CreateTable
CREATE TABLE "task_links" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "source_task_id" UUID NOT NULL,
    "target_task_id" UUID NOT NULL,
    "type" "task_link_type" NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_links_project_id_idx" ON "task_links"("project_id");

-- CreateIndex
CREATE INDEX "task_links_source_task_id_idx" ON "task_links"("source_task_id");

-- CreateIndex
CREATE INDEX "task_links_target_task_id_idx" ON "task_links"("target_task_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_links_source_task_id_target_task_id_type_key" ON "task_links"("source_task_id", "target_task_id", "type");

-- CreateIndex
CREATE INDEX "tasks_parent_id_idx" ON "tasks"("parent_id");

-- CreateIndex
CREATE INDEX "tasks_project_id_task_type_idx" ON "tasks"("project_id", "task_type");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_source_task_id_fkey" FOREIGN KEY ("source_task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_target_task_id_fkey" FOREIGN KEY ("target_task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
