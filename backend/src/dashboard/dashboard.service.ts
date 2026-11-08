import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { TaskStatus, Priority } from '@prisma/client';
import type { User } from '@prisma/client';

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
  priority: Priority;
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

const ALL_STATUSES: TaskStatus[] = [
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.DONE,
];

const ALL_PRIORITIES: Priority[] = [
  Priority.LOW,
  Priority.MEDIUM,
  Priority.HIGH,
  Priority.CRITICAL,
];

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async getDashboard(user: User, projectId: string): Promise<ProjectDashboard> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const statusGroups = await this.prisma.task.groupBy({
      by: ['status'],
      where: { projectId },
      _count: {
        _all: true,
      },
    });

    const priorityGroups = await this.prisma.task.groupBy({
      by: ['priority'],
      where: { projectId },
      _count: {
        _all: true,
      },
    });

    const statusMap = new Map<TaskStatus, number>(
      statusGroups.map((group) => [group.status, group._count._all]),
    );

    const priorityMap = new Map<Priority, number>(
      priorityGroups.map((group) => [group.priority, group._count._all]),
    );

    const tasksByStatus: DashboardStatusCount[] = ALL_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0,
    }));

    const tasksByPriority: DashboardPriorityCount[] = ALL_PRIORITIES.map(
      (priority) => ({
        priority,
        count: priorityMap.get(priority) ?? 0,
      }),
    );

    const totalTasks = tasksByStatus.reduce((sum, item) => sum + item.count, 0);
    const todoTasks = statusMap.get(TaskStatus.TODO) ?? 0;
    const inProgressTasks = statusMap.get(TaskStatus.IN_PROGRESS) ?? 0;
    const doneTasks = statusMap.get(TaskStatus.DONE) ?? 0;

    const activityStart = new Date();
    activityStart.setHours(0, 0, 0, 0);
    activityStart.setDate(activityStart.getDate() - 13);

    const [
      coveredTasks,
      totalTestCases,
      requirementLinks,
      estimateAggregate,
      spentAggregate,
      unreadNotifications,
      auditLogs,
      tasksWithEstimate,
    ] = await Promise.all([
      this.prisma.task.count({
        where: {
          projectId,
          requirementLinks: {
            some: {},
          },
        },
      }),

      this.prisma.testCase.count({
        where: { projectId },
      }),

      this.prisma.requirementLink.findMany({
        where: { projectId },
        select: {
          testCaseId: true,
        },
      }),

      this.prisma.task.aggregate({
        where: { projectId },
        _sum: {
          estimateMinutes: true,
        },
      }),

      this.prisma.timeEntry.aggregate({
        where: { projectId },
        _sum: {
          durationMinutes: true,
        },
      }),

      this.prisma.notification.count({
        where: {
          projectId,
          userId: user.id,
          isRead: false,
        },
      }),

      this.prisma.auditLog.findMany({
        where: {
          projectId,
          createdAt: {
            gte: activityStart,
          },
        },
        select: {
          createdAt: true,
        },
      }),

      this.prisma.task.findMany({
        where: {
          projectId,
          estimateMinutes: {
            not: null,
          },
        },
        select: {
          estimateMinutes: true,
          timeEntries: {
            select: {
              durationMinutes: true,
            },
          },
        },
      }),
    ]);

    const linkedTestCaseIds = new Set(
      requirementLinks.map((link) => link.testCaseId),
    );

    const linkedTestCases = linkedTestCaseIds.size;
    const unlinkedTestCases = Math.max(0, totalTestCases - linkedTestCases);

    const uncoveredTasks = Math.max(0, totalTasks - coveredTasks);

    const coveragePercent =
      totalTasks > 0 ? Math.round((coveredTasks / totalTasks) * 100) : 0;

    const estimatedMinutes = estimateAggregate._sum.estimateMinutes ?? 0;
    const spentMinutes = spentAggregate._sum.durationMinutes ?? 0;
    const remainingMinutes = Math.max(0, estimatedMinutes - spentMinutes);

    const overestimatedTasks = tasksWithEstimate.filter((task) => {
      const spentForTask = task.timeEntries.reduce(
        (sum, entry) => sum + entry.durationMinutes,
        0,
      );

      return task.estimateMinutes !== null && spentForTask > task.estimateMinutes;
    }).length;

    const activityMap = new Map<string, number>();

    for (const log of auditLogs) {
      const key = toLocalDateKey(log.createdAt);
      activityMap.set(key, (activityMap.get(key) ?? 0) + 1);
    }

    const last14Days: DashboardDailyActivityPoint[] = [];

    for (let i = 0; i < 14; i += 1) {
      const date = new Date(activityStart);
      date.setDate(activityStart.getDate() + i);

      const key = toLocalDateKey(date);

      last14Days.push({
        date: key,
        count: activityMap.get(key) ?? 0,
      });
    }

    const totals: DashboardTotals = {
      tasks: totalTasks,
      todoTasks,
      inProgressTasks,
      doneTasks,
      testCases: totalTestCases,
      coveredTasks,
      uncoveredTasks,
      coveragePercent,
      loggedMinutes: spentMinutes,
      estimatedMinutes,
      unreadNotifications,
      auditEventsLast14Days: auditLogs.length,
    };

    const timeSummary: DashboardTimeSummary = {
      estimatedMinutes,
      spentMinutes,
      remainingMinutes,
      overestimatedTasks,
    };

    const coverage: DashboardCoverageSummary = {
      totalTasks,
      coveredTasks,
      uncoveredTasks,
      coveragePercent,
      totalTestCases,
      linkedTestCases,
      unlinkedTestCases,
    };

    const activity: DashboardActivitySummary = {
      last14Days,
      totalEvents: auditLogs.length,
    };

    return {
      totals,
      tasksByStatus,
      tasksByPriority,
      timeSummary,
      coverage,
      activity,
    };
  }
}