import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateAccountDto } from './update-account.dto';

describe('UpdateAccountDto', () => {
  it('名前をトリムしメールアドレスを小文字へ正規化する', async () => {
    const dto = plainToInstance(UpdateAccountDto, {
      name: '  山田 太郎  ',
      email: '  USER@Example.COM  ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto).toEqual({
      name: '山田 太郎',
      email: 'user@example.com',
    });
  });

  it.each([
    { name: '', email: 'user@example.com' },
    { name: 'a'.repeat(51), email: 'user@example.com' },
    { name: '山田 太郎', email: '' },
    { name: '山田 太郎', email: 'invalid-email' },
  ])('不正な登録情報を拒否する: %o', async (input) => {
    const dto = plainToInstance(UpdateAccountDto, input);
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
