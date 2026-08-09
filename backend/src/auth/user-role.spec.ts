import { assertUserRole, isUserRole } from './user-role';

describe('user-role', () => {
  it.each(['user', 'admin'] as const)('accepts %s', (role) => {
    expect(isUserRole(role)).toBe(true);
    expect(() => assertUserRole(role)).not.toThrow();
  });

  it.each(['owner', '', null, undefined])('rejects an unsupported role: %p', (role) => {
    expect(isUserRole(role)).toBe(false);
    expect(() => assertUserRole(role)).toThrow('role must be either user or admin');
  });
});
