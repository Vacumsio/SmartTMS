export type ProjectRole = 'viewer' | 'member' | 'owner';

// Порядок ролей для сравнения
const ROLE_ORDER: Record<ProjectRole, number> = {
  viewer: 0,
  member: 1,
  owner: 2,
};

export function hasMinRole(
  actual: ProjectRole,
  required: ProjectRole,
): boolean {
  return ROLE_ORDER[actual] >= ROLE_ORDER[required];
}

export function isValidRole(role: string): role is ProjectRole {
  return role === 'viewer' || role === 'member' || role === 'owner';
}
