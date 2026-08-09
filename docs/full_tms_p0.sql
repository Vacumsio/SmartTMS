-- =============================================
-- P0 MVP Database Schema
-- Task Management System with Test Management
-- =============================================

-- Enable UUID extension for better ID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- ENUM TYPES
-- =============================================

-- Task status enum (simplified for MVP)
CREATE TYPE task_status_enum AS ENUM (
  'todo',
  'in_progress',
  'done'
);

-- Test result status enum
CREATE TYPE test_result_status_enum AS ENUM (
  'passed',
  'failed',
  'blocked',
  'skipped',
  'retest'
);

-- Test run status enum
CREATE TYPE test_run_status_enum AS ENUM (
  'planned',
  'in_progress',
  'completed',
  'aborted'
);

-- Priority levels (simplified)
CREATE TYPE priority_enum AS ENUM (
  'low',
  'medium',
  'high',
  'critical'
);

-- =============================================
-- CORE TABLES
-- =============================================

-- Users (simplified for MVP)
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255),
  api_key VARCHAR(64) UNIQUE,  -- For CI/CD integration
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects / Workspaces
CREATE TABLE projects (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  key VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project members (simplified - no complex RBAC)
CREATE TABLE project_members (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  role VARCHAR(20) DEFAULT 'member',  -- 'admin', 'member', 'viewer'
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

-- =============================================
-- TASK TRACKING TABLES
-- =============================================

-- Statuses (customizable per project)
CREATE TABLE statuses (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  name VARCHAR(50) NOT NULL,
  category VARCHAR(20) NOT NULL,  -- 'todo', 'in_progress', 'done'
  color VARCHAR(7) DEFAULT '#808080',
  order_index INT DEFAULT 0,
  UNIQUE(project_id, name)
);

-- Priorities (customizable per project)
CREATE TABLE priorities (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  name VARCHAR(50) NOT NULL,
  value INT NOT NULL,
  color VARCHAR(7) DEFAULT '#808080',
  UNIQUE(project_id, name)
);

-- Tasks
CREATE TABLE tasks (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  key VARCHAR(50) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  description TEXT,
  status_id BIGINT NOT NULL,
  priority_id BIGINT,
  assignee_id BIGINT,
  reporter_id BIGINT NOT NULL,
  estimate_hours DECIMAL(10,2),
  time_spent_hours DECIMAL(10,2),
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, key)
);

-- =============================================
-- TEST MANAGEMENT TABLES
-- =============================================

-- Test Suites (hierarchical)
CREATE TABLE test_suites (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  parent_suite_id BIGINT,
  order_index INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Test Cases
CREATE TABLE test_cases (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  test_suite_id BIGINT,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  preconditions TEXT,
  priority_id BIGINT,  -- Reference to priorities table
  estimate_minutes INT,
  created_by BIGINT NOT NULL,
  updated_by BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Test Case Steps
CREATE TABLE test_case_steps (
  id BIGSERIAL PRIMARY KEY,
  test_case_id BIGINT NOT NULL,
  step_number INT NOT NULL,
  action TEXT NOT NULL,
  expected_result TEXT NOT NULL,
  order_index INT DEFAULT 0
);

-- =============================================
-- CI/CD INTEGRATION TABLES
-- =============================================

-- CI/CD Test Mappings
CREATE TABLE ci_test_mappings (
  id BIGSERIAL PRIMARY KEY,
  test_case_id BIGINT NOT NULL,
  ci_system VARCHAR(50) NOT NULL,  -- 'jenkins', 'gitlab', 'github', 'custom'
  external_test_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(ci_system, external_test_id)
);

-- Test Runs
CREATE TABLE test_runs (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_by BIGINT NOT NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  status test_run_status_enum DEFAULT 'planned',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Test Run Results
CREATE TABLE test_run_results (
  id BIGSERIAL PRIMARY KEY,
  test_run_id BIGINT NOT NULL,
  test_case_id BIGINT NOT NULL,
  executed_by BIGINT,
  status test_result_status_enum NOT NULL,
  actual_result TEXT,
  comment TEXT,
  executed_at TIMESTAMPTZ DEFAULT NOW(),
  duration_seconds INT
);

-- =============================================
-- KANBAN BOARD TABLES
-- =============================================

-- Board Columns (simplified - each status is a column)
CREATE TABLE board_columns (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL,
  status_id BIGINT NOT NULL,
  order_index INT DEFAULT 0,
  UNIQUE(project_id, status_id)
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_api_key ON users(api_key);

-- Projects
CREATE INDEX idx_projects_key ON projects(key);

-- Project Members
CREATE INDEX idx_project_members_project ON project_members(project_id);
CREATE INDEX idx_project_members_user ON project_members(user_id);

-- Statuses
CREATE INDEX idx_statuses_project ON statuses(project_id);

-- Priorities
CREATE INDEX idx_priorities_project ON priorities(project_id);

-- Tasks
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_status ON tasks(status_id);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_tasks_reporter ON tasks(reporter_id);

-- Test Suites
CREATE INDEX idx_test_suites_project ON test_suites(project_id);
CREATE INDEX idx_test_suites_parent ON test_suites(parent_suite_id);

-- Test Cases
CREATE INDEX idx_test_cases_project ON test_cases(project_id);
CREATE INDEX idx_test_cases_suite ON test_cases(test_suite_id);

-- Test Case Steps
CREATE INDEX idx_test_steps_case ON test_case_steps(test_case_id);

-- CI/CD Mappings
CREATE INDEX idx_ci_mappings_lookup ON ci_test_mappings(ci_system, external_test_id);
CREATE INDEX idx_ci_mappings_test_case ON ci_test_mappings(test_case_id);

-- Test Runs
CREATE INDEX idx_test_runs_project ON test_runs(project_id);

-- Test Run Results
CREATE INDEX idx_test_results_run ON test_run_results(test_run_id);
CREATE INDEX idx_test_results_case ON test_run_results(test_case_id);

-- Board Columns
CREATE INDEX idx_board_columns_project ON board_columns(project_id);

-- =============================================
-- FOREIGN KEY CONSTRAINTS
-- =============================================

-- Project Members
ALTER TABLE project_members 
  ADD CONSTRAINT fk_pm_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

ALTER TABLE project_members 
  ADD CONSTRAINT fk_pm_user 
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Statuses
ALTER TABLE statuses 
  ADD CONSTRAINT fk_statuses_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

-- Priorities
ALTER TABLE priorities 
  ADD CONSTRAINT fk_priorities_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

-- Tasks
ALTER TABLE tasks 
  ADD CONSTRAINT fk_tasks_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

ALTER TABLE tasks 
  ADD CONSTRAINT fk_tasks_status 
  FOREIGN KEY (status_id) REFERENCES statuses(id);

ALTER TABLE tasks 
  ADD CONSTRAINT fk_tasks_priority 
  FOREIGN KEY (priority_id) REFERENCES priorities(id) ON DELETE SET NULL;

ALTER TABLE tasks 
  ADD CONSTRAINT fk_tasks_assignee 
  FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE tasks 
  ADD CONSTRAINT fk_tasks_reporter 
  FOREIGN KEY (reporter_id) REFERENCES users(id);

-- Test Suites
ALTER TABLE test_suites 
  ADD CONSTRAINT fk_ts_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

ALTER TABLE test_suites 
  ADD CONSTRAINT fk_ts_parent 
  FOREIGN KEY (parent_suite_id) REFERENCES test_suites(id) ON DELETE CASCADE;

-- Test Cases
ALTER TABLE test_cases 
  ADD CONSTRAINT fk_tc_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

ALTER TABLE test_cases 
  ADD CONSTRAINT fk_tc_suite 
  FOREIGN KEY (test_suite_id) REFERENCES test_suites(id) ON DELETE SET NULL;

ALTER TABLE test_cases 
  ADD CONSTRAINT fk_tc_priority 
  FOREIGN KEY (priority_id) REFERENCES priorities(id) ON DELETE SET NULL;

ALTER TABLE test_cases 
  ADD CONSTRAINT fk_tc_created_by 
  FOREIGN KEY (created_by) REFERENCES users(id);

ALTER TABLE test_cases 
  ADD CONSTRAINT fk_tc_updated_by 
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

-- Test Case Steps
ALTER TABLE test_case_steps 
  ADD CONSTRAINT fk_tcs_case 
  FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE CASCADE;

-- CI/CD Mappings
ALTER TABLE ci_test_mappings 
  ADD CONSTRAINT fk_ctm_test_case 
  FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE CASCADE;

-- Test Runs
ALTER TABLE test_runs 
  ADD CONSTRAINT fk_tr_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

ALTER TABLE test_runs 
  ADD CONSTRAINT fk_tr_created_by 
  FOREIGN KEY (created_by) REFERENCES users(id);

-- Test Run Results
ALTER TABLE test_run_results 
  ADD CONSTRAINT fk_trr_run 
  FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE;

ALTER TABLE test_run_results 
  ADD CONSTRAINT fk_trr_case 
  FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE CASCADE;

ALTER TABLE test_run_results 
  ADD CONSTRAINT fk_trr_executed_by 
  FOREIGN KEY (executed_by) REFERENCES users(id) ON DELETE SET NULL;

-- Board Columns
ALTER TABLE board_columns 
  ADD CONSTRAINT fk_bc_project 
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;

ALTER TABLE board_columns 
  ADD CONSTRAINT fk_bc_status 
  FOREIGN KEY (status_id) REFERENCES statuses(id) ON DELETE CASCADE;

-- =============================================
-- SEED DATA FOR MVP
-- =============================================

-- Insert default statuses for a new project (will be created when project is created)
-- Default priorities (system-wide, can be customized per project)
INSERT INTO priorities (project_id, name, value, color) VALUES
  (0, 'Low', 1, '#8B8B8B'),
  (0, 'Medium', 2, '#FFA500'),
  (0, 'High', 3, '#FF6B6B'),
  (0, 'Critical', 4, '#FF0000');

-- =============================================
-- COMMENTS FOR MVP
-- =============================================

COMMENT ON TABLE projects IS 'Workspaces/projects for organizing work';
COMMENT ON TABLE tasks IS 'Core task tracking entity with status and assignment';
COMMENT ON TABLE test_suites IS 'Hierarchical organization of test cases';
COMMENT ON TABLE test_cases IS 'Individual test cases with steps and expected results';
COMMENT ON TABLE test_runs IS 'Execution sessions for test cases';
COMMENT ON TABLE ci_test_mappings IS 'Maps external CI test IDs to internal test cases';
COMMENT ON TABLE board_columns IS 'Kanban board columns mapped to statuses';