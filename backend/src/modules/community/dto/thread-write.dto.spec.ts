import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateThreadDto } from './create-thread.dto';
import { UpdateThreadDto } from './update-thread.dto';

describe('スレッド書き込みDTO', () => {
  it('山なし・説明なしの最小作成入力を許可する', async () => {
    const dto = plainToInstance(CreateThreadDto, {
      title: '  初心者向けルート  ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.title).toBe('初心者向けルート');
  });

  it('空白だけのタイトルと100文字超過を拒否する', async () => {
    const blank = plainToInstance(CreateThreadDto, { title: '   ' });
    const tooLong = plainToInstance(CreateThreadDto, {
      title: 'a'.repeat(101),
    });

    await expect(validate(blank)).resolves.not.toHaveLength(0);
    await expect(validate(tooLong)).resolves.not.toHaveLength(0);
  });

  it('5000文字を超える説明を拒否する', async () => {
    const dto = plainToInstance(CreateThreadDto, {
      title: 'タイトル',
      description: 'a'.repeat(5001),
    });

    await expect(validate(dto)).resolves.not.toHaveLength(0);
  });

  it('更新では楽観的ロック用updatedAtを必須にする', async () => {
    const missing = plainToInstance(UpdateThreadDto, {
      title: '更新後',
    });
    const valid = plainToInstance(UpdateThreadDto, {
      updatedAt: '2026-07-30T00:00:00.000Z',
      mountainId: null,
    });

    await expect(validate(missing)).resolves.not.toHaveLength(0);
    await expect(validate(valid)).resolves.toHaveLength(0);
  });
});
