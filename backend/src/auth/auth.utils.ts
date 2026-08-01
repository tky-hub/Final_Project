const DEFAULT_FRONTEND_ORIGIN = 'http://localhost:3000';
const MAX_NICKNAME_LENGTH = 30;

export function parseTrustedOrigins(value: string | undefined): string[] {
  const origins = (value ?? DEFAULT_FRONTEND_ORIGIN)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : [DEFAULT_FRONTEND_ORIGIN];
}

export function createProfileNickname(name: string, email: string): string {
  const candidate = name.trim() || email.split('@')[0]?.trim() || 'ユーザー';

  return Array.from(candidate).slice(0, MAX_NICKNAME_LENGTH).join('');
}
