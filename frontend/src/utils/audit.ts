import type { AuditEntityType, AuditAction } from '../types';

export function formatEntityType(entityType: AuditEntityType): string {
  const labels: Record<AuditEntityType, string> = {
    task: 'Task',
    sprint: 'Sprint',
    project: 'Project',
    test_case: 'Test Case',
    test_suite: 'Test Suite',
    test_run: 'Test Run',
    tag: 'Tag',
    comment: 'Comment',
    attachment: 'Attachment',
    time_entry: 'Time Entry',
    requirement_link: 'Requirement Link',
    task_link: 'Task Link',
    project_member: 'Project Member',
  };

  return labels[entityType] || entityType;
}

export function formatAction(action: AuditAction): string {
  const labels: Record<AuditAction, string> = {
    create: 'Created',
    update: 'Updated',
    delete: 'Deleted',
  };

  return labels[action] || action;
}

export function formatFieldName(field: string): string {
  const labels: Record<string, string> = {
    title: 'Title',
    description: 'Description',
    status: 'Status',
    priority: 'Priority',
    taskType: 'Type',
    parentId: 'Parent',
    sprintId: 'Sprint',
    assigneeId: 'Assignee',
    estimateMinutes: 'Estimate',
    sortOrder: 'Sort Order',
    name: 'Name',
    goal: 'Goal',
    startDate: 'Start Date',
    endDate: 'End Date',
  };

  return labels[field] || field;
}

export function formatFieldValue(field: string, value: unknown): string {
  if (value === null || value === undefined) {
    return '—';
  }

  if (field === 'estimateMinutes' && typeof value === 'number') {
    const hours = Math.floor(value / 60);
    const minutes = value % 60;

    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
  }

  if (field === 'startDate' || field === 'endDate') {
    if (typeof value === 'string') {
      return new Date(value).toLocaleDateString();
    }
  }

  if (typeof value === 'string') {
    return value.length > 50 ? `${value.slice(0, 50)}...` : value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return JSON.stringify(value);
}

export function getActionColor(action: AuditAction): string {
  switch (action) {
    case 'create':
      return '#28a745';
    case 'update':
      return '#007bff';
    case 'delete':
      return '#dc3545';
    default:
      return '#6c757d';
  }
}
