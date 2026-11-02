-- CreateEnum
CREATE TYPE "requirement_link_type" AS ENUM ('covers');

-- CreateTable
CREATE TABLE "requirement_links" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "test_case_id" UUID NOT NULL,
    "link_type" "requirement_link_type" NOT NULL DEFAULT 'covers',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "requirement_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "requirement_links_project_id_idx" ON "requirement_links"("project_id");

-- CreateIndex
CREATE INDEX "requirement_links_task_id_idx" ON "requirement_links"("task_id");

-- CreateIndex
CREATE INDEX "requirement_links_test_case_id_idx" ON "requirement_links"("test_case_id");

-- CreateIndex
CREATE UNIQUE INDEX "requirement_links_task_id_test_case_id_link_type_key" ON "requirement_links"("task_id", "test_case_id", "link_type");

-- AddForeignKey
ALTER TABLE "requirement_links" ADD CONSTRAINT "requirement_links_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirement_links" ADD CONSTRAINT "requirement_links_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirement_links" ADD CONSTRAINT "requirement_links_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "test_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirement_links" ADD CONSTRAINT "requirement_links_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
