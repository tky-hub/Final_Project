import { UserRole } from './user-role';

export const USER_ROLE_READER = Symbol('USER_ROLE_READER');

export interface UserRoleReader {
  findRole(userId: string): Promise<UserRole | null>;
}
