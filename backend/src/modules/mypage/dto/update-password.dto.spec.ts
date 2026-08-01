import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdatePasswordDto } from './update-password.dto';

describe('UpdatePasswordDto', () => {
  it('8文字以上で確認用パスワードが一致すれば受け付ける', async () => {
    const dto = plainToInstance(UpdatePasswordDto, {
      currentPassword: 'current-password',
      newPassword: 'new-password',
      confirmPassword: 'new-password',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('8文字未満の新しいパスワードを拒否する', async () => {
    const dto = plainToInstance(UpdatePasswordDto, {
      currentPassword: 'current-password',
      newPassword: 'short',
      confirmPassword: 'short',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('確認用パスワードが一致しない場合は拒否する', async () => {
    const dto = plainToInstance(UpdatePasswordDto, {
      currentPassword: 'current-password',
      newPassword: 'new-password',
      confirmPassword: 'different-password',
    });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'confirmPassword')).toBe(true);
  });
});
