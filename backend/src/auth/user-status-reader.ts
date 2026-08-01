export const USER_STATUS_READER = Symbol('USER_STATUS_READER');

export interface UserStatusReader {
  findStatus(userId: string): Promise<string | null>;
}
