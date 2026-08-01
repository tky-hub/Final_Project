import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { WithdrawAccountDto } from './withdraw-account.dto';

describe('WithdrawAccountDto', () => {
  it('現在のパスワードがあれば受け付ける', async () => {
    const dto = plainToInstance(WithdrawAccountDto, {
      currentPassword: 'current-password',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each([{ currentPassword: '' }, {}, { currentPassword: 12345678 }])(
    '現在のパスワードが不正なら拒否する: %o',
    async (input) => {
      const dto = plainToInstance(WithdrawAccountDto, input);
      expect(await validate(dto)).not.toHaveLength(0);
    },
  );
});
