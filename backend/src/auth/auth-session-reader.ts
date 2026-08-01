export const AUTH_SESSION_READER = Symbol('AUTH_SESSION_READER');

export interface AuthSession {
  user: {
    id: string;
  };
}

export interface AuthSessionReader {
  getSession(headers: Headers): Promise<AuthSession | null>;
}
