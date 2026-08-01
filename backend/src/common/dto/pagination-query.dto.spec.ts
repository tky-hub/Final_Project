import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PaginationQueryDto } from './pagination-query.dto';

/**
 * PaginationQueryDto の単体テスト。
 * plainToInstance() + validate() の組み合わせは、NestJSのValidationPipeが
 * 内部的に行っている処理と同じもの。実際のリクエストを模して検証する。
 */
describe('PaginationQueryDto', () => {
  it('未指定時はデフォルト値（page=1, limit=20）になる', async () => {
    // クエリパラメータが何も無い状態（例：GET /api/posts）を再現
    const dto = plainToInstance(PaginationQueryDto, {});
    const errors = await validate(dto);

    expect(errors).toHaveLength(0); // バリデーションエラーが発生しないこと
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(20);
    expect(dto.skip).toBe(0);
  });

  it('クエリパラメータ（文字列）を数値に変換する', async () => {
    // 実際のURLクエリは常に文字列で届くため、意図的に文字列'2'で検証する
    const dto = plainToInstance(PaginationQueryDto, { page: '2', limit: '10' });
    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(2); // 文字列'2' → 数値2に変換されていることを確認
    expect(dto.limit).toBe(10);
    expect(dto.skip).toBe(10); // (2-1)*10 = 10
  });

  it('limitが100を超える場合はバリデーションエラーになる', async () => {
    // 上限(100)を超えた不正な値を送ってきた想定
    const dto = plainToInstance(PaginationQueryDto, { limit: '101' });
    const errors = await validate(dto);

    expect(errors.length).toBeGreaterThan(0);
  });

  it('pageが0以下の場合はバリデーションエラーになる', async () => {
    // 0以下のページ番号は意味を持たないため弾かれることを確認
    const dto = plainToInstance(PaginationQueryDto, { page: '0' });
    const errors = await validate(dto);

    expect(errors.length).toBeGreaterThan(0);
  });
});
