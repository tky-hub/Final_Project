import { createProfileNickname, parseTrustedOrigins } from './auth.utils';

describe('auth utils', () => {
  describe('parseTrustedOrigins', () => {
    it('uses the local frontend when the setting is missing', () => {
      expect(parseTrustedOrigins(undefined)).toEqual(['http://localhost:3000']);
    });

    it('parses and trims comma-separated origins', () => {
      expect(parseTrustedOrigins('http://localhost:3000, https://app.example.com ')).toEqual([
        'http://localhost:3000',
        'https://app.example.com',
      ]);
    });
  });

  describe('createProfileNickname', () => {
    it('uses the trimmed user name', () => {
      expect(createProfileNickname(' 山田 太郎 ', 'user@example.com')).toBe('山田 太郎');
    });

    it('falls back to the email local part', () => {
      expect(createProfileNickname(' ', 'user@example.com')).toBe('user');
    });

    it('limits the nickname to 30 characters', () => {
      expect(createProfileNickname('あ'.repeat(31), 'user@example.com')).toHaveLength(30);
    });
  });
});
