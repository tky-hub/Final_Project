import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindMemoriesQueryDto } from './find-memories-query.dto';

describe('FindMemoriesQueryDto', () => {
  it('年月・並び順・ページネーションを受け付ける', async () => {
    const dto = plainToInstance(FindMemoriesQueryDto, {
      yearMonth: '2026-08',
      sort: 'asc',
      page: '2',
      limit: '10',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(10);
    expect(dto.skip).toBe(10);
  });

  it('未指定時は新しい順・1ページ20件になる', async () => {
    const dto = plainToInstance(FindMemoriesQueryDto, {});

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto).toMatchObject({ sort: 'desc', page: 1, limit: 20 });
  });

  it.each([
    { yearMonth: '2026-8' },
    { yearMonth: '2026-13' },
    { yearMonth: 'invalid' },
    { sort: 'newest' },
    { page: '0' },
    { limit: '101' },
  ])('不正な検索条件を拒否する: %o', async (input) => {
    const dto = plainToInstance(FindMemoriesQueryDto, input);
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
