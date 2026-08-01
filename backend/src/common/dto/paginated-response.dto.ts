/**
 * 一覧取得系エンドポイントが返すレスポンスの共通形式。
 * どのモジュール（posts / announcements 等）の一覧APIでも、
 * この形に統一することでフロント側の実装を共通化できる。
 */
export interface PaginatedResponse<T> {
  /** 実際のデータ本体（このページ分のみ） */
  items: T[];
  /** リクエストされたページ番号 */
  page: number;
  /** リクエストされた1ページあたりの件数 */
  limit: number;
  /** 条件に合致する全件数（ページングUIで「全◯件」等を表示する際に使う） */
  totalCount: number;
  /** 次のページが存在するかどうか */
  hasNext: boolean;
}

/**
 * PaginatedResponse を組み立てるヘルパー関数。
 * 各コントローラで同じ計算（hasNextの判定等）を毎回書かずに済むようにする。
 *
 * 【使用例（コントローラ側）】
 * @Get()
 * async findAll(@Query() pagination: PaginationQueryDto) {
 *   const [items, totalCount] = await this.postsService.findAllPaginated(pagination);
 *   return buildPaginatedResponse(items, totalCount, pagination.page, pagination.limit);
 * }
 */
export function buildPaginatedResponse<T>(
  items: T[],
  totalCount: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  return {
    items,
    page,
    limit,
    totalCount,
    // 例）totalCount=45, page=3, limit=20 の場合
    //     3*20=60 > 45 なので hasNext は false（もう次のページは無い）
    hasNext: page * limit < totalCount,
  };
}
