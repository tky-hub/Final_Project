import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindThreadsQueryDto } from './find-threads-query.dto';

describe('FindThreadsQueryDto', () => {
  it('ページ番号と件数を数値に変換する', async () => {
    const dto = plainToInstance(FindThreadsQueryDto, {
      page: '2',
      limit: '20',
      status: 'open',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(20);
    expect(dto.skip).toBe(20);
  });

  it('不正な状態と上限超過を拒否する', async () => {
    const dto = plainToInstance(FindThreadsQueryDto, {
      status: 'deleted',
      limit: '101',
    });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['status', 'limit']),
    );
  });
});
