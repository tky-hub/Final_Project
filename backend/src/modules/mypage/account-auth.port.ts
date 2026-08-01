export const ACCOUNT_AUTH = Symbol('ACCOUNT_AUTH');

export interface AccountAuthGateway {
  updateName(headers: Headers, name: string): Promise<string[]>;
  changeEmail(headers: Headers, newEmail: string): Promise<string[]>;
  changePassword(headers: Headers, currentPassword: string, newPassword: string): Promise<string[]>;
  verifyPassword(headers: Headers, password: string): Promise<void>;
}
