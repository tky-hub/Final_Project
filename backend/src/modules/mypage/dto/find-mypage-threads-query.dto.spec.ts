import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindMypageThreadsQueryDto } from './find-mypage-threads-query.dto';

describe('FindMypageThreadsQueryDto', () => {
  it('ページング文字列を数値に変換する', async () => {
    const dto = plainToInstance(FindMypageThreadsQueryDto, {
      status: 'deleted',
      createdFrom: '2026-07-01T00:00:00.000Z',
      createdTo: '2026-07-31T23:59:59.999Z',
      page: '2',
      limit: '50',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(50);
    expect(dto.skip).toBe(50);
  });

  it.each([
    { status: 'invalid' },
    { createdFrom: 'not-a-date' },
    { createdTo: 'not-a-date' },
    { page: '0' },
    { limit: '101' },
  ])('不正な検索条件を拒否する: %o', async (input) => {
    const dto = plainToInstance(FindMypageThreadsQueryDto, input);
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
