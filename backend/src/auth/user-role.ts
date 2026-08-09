export const USER_ROLES = ['user', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && USER_ROLES.includes(value as UserRole);
}

export function assertUserRole(value: unknown): asserts value is UserRole {
  if (!isUserRole(value)) {
    throw new Error('role must be either user or admin');
  }
}
