CREATE EXTENSION IF NOT EXISTS vector;

CREATE TYPE "link_type_enum" AS ENUM (
  'blocks',
  'relates_to',
  'duplicates',
  'depends_on'
);

CREATE TYPE "test_run_status_enum" AS ENUM (
  'planned',
  'in_progress',
  'completed',
  'aborted'
);

CREATE TYPE "test_result_status_enum" AS ENUM (
  'passed',
  'failed',
  'blocked',
  'skipped',
  'retest'
);

CREATE TYPE "activity_action_enum" AS ENUM (
  'created',
  'updated_status',
  'updated_assignee',
  'commented',
  'attached'
);

CREATE TABLE "users" (
  "id" BIGSERIAL PRIMARY KEY,
  "email" VARCHAR(255) UNIQUE NOT NULL,
  "password_hash" VARCHAR(255) NOT NULL,
  "full_name" VARCHAR(255),
  "avatar_url" TEXT,
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMPTZ DEFAULT (NOW()),
  "updated_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "projects" (
  "id" BIGSERIAL PRIMARY KEY,
  "name" VARCHAR(255) NOT NULL,
  "key" VARCHAR(50) UNIQUE NOT NULL,
  "description" TEXT,
  "avatar_url" TEXT,
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMPTZ DEFAULT (NOW()),
  "updated_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "roles" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(50) NOT NULL,
  "color" VARCHAR(7),
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "project_members" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "user_id" BIGINT NOT NULL,
  "role_id" BIGINT NOT NULL,
  "joined_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "permissions" (
  "id" BIGSERIAL PRIMARY KEY,
  "role_id" BIGINT NOT NULL,
  "resource" VARCHAR(50) NOT NULL,
  "action" VARCHAR(50) NOT NULL
);

CREATE TABLE "issue_types" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(50) NOT NULL,
  "icon" VARCHAR(50),
  "color" VARCHAR(7),
  "is_default" BOOLEAN DEFAULT false
);

CREATE TABLE "priority" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(50) NOT NULL,
  "value" INT NOT NULL,
  "color" VARCHAR(7)
);

CREATE TABLE "status" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(50) NOT NULL,
  "category" VARCHAR(20) NOT NULL,
  "color" VARCHAR(7),
  "order_index" INT DEFAULT 0
);

CREATE TABLE "sprints" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "goal" TEXT,
  "start_date" TIMESTAMPTZ,
  "end_date" TIMESTAMPTZ,
  "status_id" BIGINT,
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "tasks" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "key" VARCHAR(50) NOT NULL,
  "summary" VARCHAR(500) NOT NULL,
  "description" TEXT,
  "type_id" BIGINT,
  "status_id" BIGINT,
  "priority_id" BIGINT,
  "assignee_id" BIGINT,
  "reporter_id" BIGINT NOT NULL,
  "sprint_id" BIGINT,
  "parent_task_id" BIGINT,
  "estimate_hours" DECIMAL(10,2),
  "time_spent_hours" DECIMAL(10,2),
  "due_date" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ DEFAULT (NOW()),
  "updated_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "task_links" (
  "id" BIGSERIAL PRIMARY KEY,
  "source_task_id" BIGINT NOT NULL,
  "target_task_id" BIGINT NOT NULL,
  "link_type" link_type_enum NOT NULL,
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "comments" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT NOT NULL,
  "user_id" BIGINT NOT NULL,
  "content" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ DEFAULT (NOW()),
  "updated_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "attachments" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT,
  "user_id" BIGINT NOT NULL,
  "file_name" VARCHAR(255) NOT NULL,
  "file_path" TEXT NOT NULL,
  "file_size" BIGINT,
  "mime_type" VARCHAR(100),
  "uploaded_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "activity_log" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT NOT NULL,
  "user_id" BIGINT NOT NULL,
  "action_type" activity_action_enum NOT NULL,
  "old_value" JSONB,
  "new_value" JSONB,
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "task_board_columns" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "status_id" BIGINT NOT NULL,
  "order_index" INT DEFAULT 0
);

CREATE TABLE "test_suites" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "parent_suite_id" BIGINT,
  "order_index" INT DEFAULT 0,
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "test_cases" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "test_suite_id" BIGINT,
  "title" VARCHAR(500) NOT NULL,
  "description" TEXT,
  "preconditions" TEXT,
  "priority_id" BIGINT,
  "estimate_minutes" INT,
  "created_by" BIGINT NOT NULL,
  "updated_by" BIGINT,
  "created_at" TIMESTAMPTZ DEFAULT (NOW()),
  "updated_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "test_case_steps" (
  "id" BIGSERIAL PRIMARY KEY,
  "test_case_id" BIGINT NOT NULL,
  "step_number" INT NOT NULL,
  "action" TEXT NOT NULL,
  "expected_result" TEXT NOT NULL,
  "order_index" INT DEFAULT 0
);

CREATE TABLE "task_test_cases" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT NOT NULL,
  "test_case_id" BIGINT NOT NULL,
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "test_runs" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "sprint_id" BIGINT,
  "name" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "created_by" BIGINT NOT NULL,
  "started_at" TIMESTAMPTZ,
  "completed_at" TIMESTAMPTZ,
  "status" test_run_status_enum DEFAULT 'planned'
);

CREATE TABLE "test_run_results" (
  "id" BIGSERIAL PRIMARY KEY,
  "test_run_id" BIGINT NOT NULL,
  "test_case_id" BIGINT NOT NULL,
  "executed_by" BIGINT,
  "status" test_result_status_enum NOT NULL,
  "actual_result" TEXT,
  "comment" TEXT,
  "executed_at" TIMESTAMPTZ DEFAULT (NOW()),
  "duration_seconds" INT
);

CREATE TABLE "test_run_result_attachments" (
    "id"                 BIGSERIAL PRIMARY KEY,
    "test_run_result_id" BIGINT NOT NULL,
    "attachment_id"      BIGINT NOT NULL,
    "created_at"         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE "ci_test_mappings" (
    "id"               BIGSERIAL PRIMARY KEY,
    "test_case_id"     BIGINT       NOT NULL,
    "ci_system"        VARCHAR(50)  NOT NULL,
    "external_test_id" VARCHAR(255) NOT NULL,
    "created_at"       TIMESTAMPTZ  DEFAULT NOW(),
    "updated_at"       TIMESTAMPTZ  DEFAULT NOW(),
    UNIQUE ("ci_system", "external_test_id")
);

CREATE TABLE "tags" (
  "id" BIGSERIAL PRIMARY KEY,
  "project_id" BIGINT NOT NULL,
  "name" VARCHAR(50) NOT NULL,
  "color" VARCHAR(7)
);

CREATE TABLE "task_tags" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT NOT NULL,
  "tag_id" BIGINT NOT NULL
);

CREATE TABLE "task_embeddings" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT UNIQUE NOT NULL,
  "embedding_vector" vector(384),
  "generated_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE TABLE "ai_suggestions" (
  "id" BIGSERIAL PRIMARY KEY,
  "task_id" BIGINT NOT NULL,
  "suggestion_type" VARCHAR(50) NOT NULL,
  "content" JSONB NOT NULL,
  "confidence_score" DECIMAL(3,2),
  "is_accepted" BOOLEAN,
  "created_at" TIMESTAMPTZ DEFAULT (NOW())
);

CREATE UNIQUE INDEX ON "roles" ("project_id", "name");

CREATE INDEX "idx_roles_project" ON "roles" ("project_id");

CREATE UNIQUE INDEX ON "project_members" ("project_id", "user_id");

CREATE INDEX "idx_project_members_project" ON "project_members" ("project_id");

CREATE INDEX "idx_project_members_user" ON "project_members" ("user_id");

CREATE UNIQUE INDEX ON "permissions" ("role_id", "resource", "action");

CREATE INDEX "idx_permissions_role" ON "permissions" ("role_id");

CREATE INDEX "idx_issue_types_project" ON "issue_types" ("project_id");

CREATE INDEX "idx_priority_project" ON "priority" ("project_id");

CREATE INDEX "idx_status_project" ON "status" ("project_id");

CREATE INDEX "idx_sprints_project" ON "sprints" ("project_id");

CREATE UNIQUE INDEX ON "tasks" ("project_id", "key");

CREATE INDEX "idx_tasks_project" ON "tasks" ("project_id");

CREATE INDEX "idx_tasks_status" ON "tasks" ("status_id");

CREATE INDEX "idx_tasks_assignee" ON "tasks" ("assignee_id");

CREATE INDEX "idx_tasks_sprint" ON "tasks" ("sprint_id");

CREATE INDEX "idx_tasks_reporter" ON "tasks" ("reporter_id");

CREATE INDEX "idx_tasks_parent" ON "tasks" ("parent_task_id");

CREATE INDEX "idx_task_links_source" ON "task_links" ("source_task_id");

CREATE INDEX "idx_task_links_target" ON "task_links" ("target_task_id");

CREATE INDEX "idx_comments_task" ON "comments" ("task_id");

CREATE INDEX "idx_attachments_task" ON "attachments" ("task_id");

CREATE INDEX "idx_activity_log_task" ON "activity_log" ("task_id");

CREATE UNIQUE INDEX ON "task_board_columns" ("project_id", "status_id");

CREATE INDEX "idx_board_columns_project" ON "task_board_columns" ("project_id");

CREATE INDEX "idx_test_suites_project" ON "test_suites" ("project_id");

CREATE INDEX "idx_test_cases_project" ON "test_cases" ("project_id");

CREATE INDEX "idx_test_cases_suite" ON "test_cases" ("test_suite_id");

CREATE INDEX "idx_test_steps_case" ON "test_case_steps" ("test_case_id");

CREATE UNIQUE INDEX ON "task_test_cases" ("task_id", "test_case_id");

CREATE INDEX "idx_task_test_cases_task" ON "task_test_cases" ("task_id");

CREATE INDEX "idx_task_test_cases_case" ON "task_test_cases" ("test_case_id");

CREATE INDEX "idx_test_runs_project" ON "test_runs" ("project_id");

CREATE INDEX "idx_test_results_run" ON "test_run_results" ("test_run_id");

CREATE INDEX "idx_test_results_case" ON "test_run_results" ("test_case_id");

CREATE UNIQUE INDEX ON "tags" ("project_id", "name");

CREATE INDEX "idx_tags_project" ON "tags" ("project_id");

CREATE UNIQUE INDEX ON "task_tags" ("task_id", "tag_id");

CREATE INDEX "idx_task_tags_task" ON "task_tags" ("task_id");

CREATE INDEX "idx_task_embeddings_vector" ON "task_embeddings" USING HNSW ("embedding_vector" vector_cosine_ops);

-- Быстрый поиск по внешнему ID (для входящих результатов из CI)
CREATE INDEX "idx_ci_mappings_lookup" ON "ci_test_mappings" ("ci_system", "external_test_id");

-- Быстрый поиск всех маппингов конкретного тест-кейса
CREATE INDEX "idx_ci_mappings_test_case" ON "ci_test_mappings" ("test_case_id");

CREATE UNIQUE INDEX ON "test_run_result_attachments" ("test_run_result_id", "attachment_id");

CREATE INDEX "idx_trra_result" ON "test_run_result_attachments" ("test_run_result_id");

CREATE INDEX "idx_trra_attachment" ON "test_run_result_attachments" ("attachment_id");

ALTER TABLE "roles" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "project_members" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "project_members" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "project_members" ADD FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "permissions" ADD FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "issue_types" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "priority" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "status" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "sprints" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "sprints" ADD FOREIGN KEY ("status_id") REFERENCES "status" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("type_id") REFERENCES "issue_types" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("status_id") REFERENCES "status" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("priority_id") REFERENCES "priority" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("assignee_id") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("reporter_id") REFERENCES "users" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("sprint_id") REFERENCES "sprints" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tasks" ADD FOREIGN KEY ("parent_task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_links" ADD FOREIGN KEY ("source_task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_links" ADD FOREIGN KEY ("target_task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "comments" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "comments" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "attachments" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "attachments" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "activity_log" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "activity_log" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_board_columns" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_board_columns" ADD FOREIGN KEY ("status_id") REFERENCES "status" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_suites" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_suites" ADD FOREIGN KEY ("parent_suite_id") REFERENCES "test_suites" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_cases" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_cases" ADD FOREIGN KEY ("test_suite_id") REFERENCES "test_suites" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_cases" ADD FOREIGN KEY ("priority_id") REFERENCES "priority" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_cases" ADD FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_cases" ADD FOREIGN KEY ("updated_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_case_steps" ADD FOREIGN KEY ("test_case_id") REFERENCES "test_cases" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_test_cases" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_test_cases" ADD FOREIGN KEY ("test_case_id") REFERENCES "test_cases" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_runs" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_runs" ADD FOREIGN KEY ("sprint_id") REFERENCES "sprints" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_runs" ADD FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_run_results" ADD FOREIGN KEY ("test_run_id") REFERENCES "test_runs" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_run_results" ADD FOREIGN KEY ("test_case_id") REFERENCES "test_cases" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_run_results" ADD FOREIGN KEY ("executed_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "tags" ADD FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_tags" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_tags" ADD FOREIGN KEY ("tag_id") REFERENCES "tags" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "task_embeddings" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "ai_suggestions" ADD FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

-- FK на test_cases
ALTER TABLE "ci_test_mappings" ADD FOREIGN KEY ("test_case_id") REFERENCES "test_cases" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_run_result_attachments"
    ADD FOREIGN KEY ("test_run_result_id")
    REFERENCES "test_run_results" ("id")
    ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "test_run_result_attachments"
    ADD FOREIGN KEY ("attachment_id")
    REFERENCES "attachments" ("id")
    ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;