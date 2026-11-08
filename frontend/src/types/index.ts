export interface User {
  id: string;
  email: string;
  name: string;
}

export type ProjectRole = 'viewer' | 'member' | 'owner';

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: ProjectRole;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  inboundToken?: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TaskType = 'EPIC' | 'STORY' | 'TASK' | 'SUBTASK';
export type TaskLinkType =
  | 'BLOCKS'
  | 'RELATES_TO'
  | 'DUPLICATES'
  | 'DEPENDS_ON';

export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED';

export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal: string | null;
  status: SprintStatus;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  tasks?: Task[];
  _count?: {
    tasks: number;
  };
}

export interface TaskSummary {
  id: string;
  title: string;
  taskType: TaskType;
  status: TaskStatus;
  priority?: TaskPriority;
}

export interface Tag {
  id: string;
  projectId: string;
  name: string;
  color: string | null;
  createdById: string;
  createdAt: string;
}

export interface TaskComment {
  id: string;
  projectId: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
}

export interface TaskAttachment {
  id: string;
  projectId: string;
  taskId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  uploadedById: string;
  createdAt: string;
  uploadedBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface TimeEntry {
  id: string;
  projectId: string;
  taskId: string;
  userId: string;
  durationMinutes: number;
  description: string | null;
  loggedAt: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export type AuditEntityType =
  | 'task'
  | 'sprint'
  | 'project'
  | 'test_case'
  | 'test_suite'
  | 'test_run'
  | 'tag'
  | 'comment'
  | 'attachment'
  | 'time_entry'
  | 'requirement_link'
  | 'task_link'
  | 'project_member';

export type AuditAction = 'create' | 'update' | 'delete';

export interface AuditLog {
  id: string;
  projectId: string;
  userId: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  changes: Record<string, { old: unknown; new: unknown }> | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export type NotificationType =
  | 'task_assigned'
  | 'task_completed'
  | 'comment_added'
  | 'sprint_completed';

export interface Notification {
  id: string;
  userId: string;
  projectId: string;
  type: NotificationType;
  title: string;
  body: string | null;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListResponse {
  items: Notification[];
  total: number;
  unreadCount: number;
  limit: number;
  offset: number;
}

export interface DashboardTotals {
  tasks: number;
  todoTasks: number;
  inProgressTasks: number;
  doneTasks: number;
  testCases: number;
  coveredTasks: number;
  uncoveredTasks: number;
  coveragePercent: number;
  loggedMinutes: number;
  estimatedMinutes: number;
  unreadNotifications: number;
  auditEventsLast14Days: number;
}

export interface DashboardStatusCount {
  status: TaskStatus;
  count: number;
}

export interface DashboardPriorityCount {
  priority: TaskPriority;
  count: number;
}

export interface DashboardTimeSummary {
  estimatedMinutes: number;
  spentMinutes: number;
  remainingMinutes: number;
  overestimatedTasks: number;
}

export interface DashboardCoverageSummary {
  totalTasks: number;
  coveredTasks: number;
  uncoveredTasks: number;
  coveragePercent: number;
  totalTestCases: number;
  linkedTestCases: number;
  unlinkedTestCases: number;
}

export interface DashboardDailyActivityPoint {
  date: string;
  count: number;
}

export interface DashboardActivitySummary {
  last14Days: DashboardDailyActivityPoint[];
  totalEvents: number;
}

export interface ProjectDashboard {
  totals: DashboardTotals;
  tasksByStatus: DashboardStatusCount[];
  tasksByPriority: DashboardPriorityCount[];
  timeSummary: DashboardTimeSummary;
  coverage: DashboardCoverageSummary;
  activity: DashboardActivitySummary;
}

export interface Task {
  id: string;
  projectId: string;
  sprintId: string | null;
  parentId: string | null;
  taskType: TaskType;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assignee?: {
    id: string;
    name: string;
    email: string;
  } | null;
  createdById: string;
  sortOrder: number;
  estimateMinutes: number | null;
  timeSpentMinutes: number;
  remainingMinutes: number | null;
  createdAt: string;
  updatedAt: string;
  parent?: TaskSummary | null;
  children?: TaskSummary[];
  sprint?: Sprint | null;
  tags?: Tag[];
  _count?: {
    children: number;
    comments?: number;
  };
}

export interface TaskLink {
  id: string;
  type: TaskLinkType;
  direction: 'outgoing' | 'incoming';
  createdAt: string;
  relatedTask: TaskSummary;
}

export type RequirementLinkType = 'COVERS';

export interface TraceabilityMatrixRow {
  id: string;
  title: string;
  taskType: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  testCases: {
    id: string;
    title: string;
    externalId: string | null;
    priority: TaskPriority | null;
  }[];
  covered: boolean;
}

export interface TraceabilityStats {
  totalTasks: number;
  coveredTasks: number;
  uncoveredTasks: number;
  coveragePercent: number;
  totalTestCases: number;
  linkedTestCases: number;
  unlinkedTestCases: number;
}

export interface TraceabilityMatrix {
  matrix: TraceabilityMatrixRow[];
  uncoveredTestCases: {
    id: string;
    title: string;
    externalId: string | null;
    priority: TaskPriority | null;
    suiteId: string | null;
  }[];
  stats: TraceabilityStats;
}

export interface TestSuite {
  id: string;
  projectId: string;
  parentId: string | null;
  name: string;
  description: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  children?: TestSuite[];
}

export interface TestCaseStep {
  id?: string;
  stepNumber: number;
  action: string;
  expectedResult: string;
  testData: string | null;
}

export interface TestCase {
  id: string;
  projectId: string;
  suiteId: string | null;
  title: string;
  description: string | null;
  preconditions: string | null;
  externalId: string | null;
  priority: TaskPriority | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  steps: TestCaseStep[];
}

export type TestRunSource = 'MANUAL' | 'CI';
export type TestRunStatus = 'CREATED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
export type TestResultStatus =
  | 'PASSED'
  | 'FAILED'
  | 'BLOCKED'
  | 'SKIPPED'
  | 'RETEST';

export interface TestRun {
  id: string;
  projectId: string;
  name: string;
  source: TestRunSource;
  status: TestRunStatus;
  pipelineId: string | null;
  jobId: string | null;
  externalKey: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TestRunItem {
  id: string;
  testRunId: string;
  testCaseId: string;
  status: TestResultStatus;
  durationMs: number | null;
  errorMessage: string | null;
  externalTestId: string | null;
  executedAt: string | null;
  createdAt: string;
  updatedAt: string;
  testCase?: {
    id: string;
    title: string;
    externalId: string | null;
  };
}

export interface TestRunCounts {
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  skipped: number;
  retest: number;
}

export interface TestRunWithDetails extends TestRun {
  items: TestRunItem[];
  counts: TestRunCounts;
}

export interface CiIntegration {
  id: string;
  projectId: string;
  name: string;
  provider: string;
  baseUrl: string;
  pipelineReference: string | null;
  enabled: boolean;
  hasToken: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TriggerResult {
  success: boolean;
  status: number;
  response: unknown;
}
