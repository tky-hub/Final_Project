import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RecommendMountainsDto } from './recommend-mountains.dto';

describe('RecommendMountainsDto', () => {
  it.each(['', '   ', 'x'.repeat(501)])('空白または500文字超を拒否する', async (query) => {
    const dto = plainToInstance(RecommendMountainsDto, { query });
    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('1〜500文字と1〜5件の範囲を受け入れる', async () => {
    const dto = plainToInstance(RecommendMountainsDto, { query: '  紅葉の山  ', limit: 5 });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.query).toBe('紅葉の山');
  });

  it('6件以上の要求を拒否する', async () => {
    const dto = plainToInstance(RecommendMountainsDto, { query: '紅葉の山', limit: 6 });
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
