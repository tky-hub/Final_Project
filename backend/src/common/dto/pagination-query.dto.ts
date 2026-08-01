import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * 一覧取得系エンドポイント共通のクエリパラメータDTO。
 * `GET /api/posts?page=1&limit=20` のようなリクエストを受け取る際に使う。
 *
 * 【使い方（コントローラ側）】
 * @Get()
 * findAll(@Query() pagination: PaginationQueryDto) { ... }
 *
 * これだけで下記が自動的に行われる：
 *   - クエリパラメータ（文字列）を数値に変換（@Type）
 *   - 未指定時にデフォルト値を適用
 *   - 不正な値（負数・上限超過等）は自動的に400エラーになる
 *     → その400エラーは all-exceptions.filter.ts が拾って規約通りの形に変換する
 *
 * 【前提】main.ts で ValidationPipe に { transform: true } を
 * 渡していないと @Type() による型変換が効かないので注意。
 */
export class PaginationQueryDto {
  /** 取得したいページ番号（1始まり）。未指定時は1ページ目 */
  @IsOptional() // ?page= が付いていなくてもエラーにしない
  @Type(() => Number) // クエリパラメータは常に文字列で届くため、数値に変換する
  @IsInt()
  @Min(1) // 0以下やマイナスのページ指定を防ぐ
  page: number = 1;

  /** 1ページあたりの件数。未指定時は20件 */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100) // 上限を設けないと ?limit=100000 のような大量取得リクエストでDB負荷が跳ね上がるため制限
  limit: number = 20;

  /**
   * DBクエリで使う「先頭から何件スキップするか」を計算するgetter。
   * 例）page=3, limit=20 のとき → (3-1)*20 = 40件スキップして41件目から取得
   * サービス層で `findMany({ skip: pagination.skip, take: pagination.limit })` のように使う想定。
   */
  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}
