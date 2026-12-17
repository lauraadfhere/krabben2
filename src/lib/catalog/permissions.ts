// Least-privilege staff roles, stored as Appwrite user labels.
// `storeadmin` remains the super-admin label used by the existing admin area.

export const staffRoles = ['storeadmin', 'catalogadmin', 'editor', 'reviewer', 'analyst'] as const;
export type StaffRole = (typeof staffRoles)[number];

export const permissions = {
  'catalog:read': ['storeadmin', 'catalogadmin', 'editor', 'reviewer', 'analyst'],
  'catalog:write': ['storeadmin', 'catalogadmin', 'editor'],
  'catalog:publish': ['storeadmin', 'catalogadmin', 'reviewer'],
  'catalog:delete': ['storeadmin', 'catalogadmin'],
  'providers:manage': ['storeadmin', 'catalogadmin'],
  'inbox:manage': ['storeadmin', 'catalogadmin'],
  'analytics:read': ['storeadmin', 'catalogadmin', 'analyst'],
  'audit:read': ['storeadmin', 'catalogadmin'],
  'data:export': ['storeadmin']
} as const satisfies Record<string, readonly StaffRole[]>;

export type Permission = keyof typeof permissions;

export function hasPermission(labels: readonly string[], permission: Permission): boolean {
  return (permissions[permission] as readonly string[]).some((role) => labels.includes(role));
}

export function isStaff(labels: readonly string[]): boolean {
  return staffRoles.some((role) => labels.includes(role));
}

/** Workflow transitions an editor may make without reviewer rights. */
export const editorStatuses = ['draft', 'pending_review'] as const;
