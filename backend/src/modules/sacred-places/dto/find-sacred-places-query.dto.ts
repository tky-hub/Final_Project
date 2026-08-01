import { IsOptional, IsString } from 'class-validator';

/**
 * GET /api/sacred-places のクエリパラメータ
 * docs-api-design-mountains.md 3-1節（#1・#2）に対応
 */
export class FindSacredPlacesQueryDto {
  /**
   * カテゴリID（categories.id）での絞り込み。省略時は全件対象
   */
  @IsOptional()
  @IsString()
  category?: string;

  /**
   * キーワード検索。聖地名・説明文を部分一致（大文字小文字を区別しない）で検索
   */
  @IsOptional()
  @IsString()
  keyword?: string;
}
