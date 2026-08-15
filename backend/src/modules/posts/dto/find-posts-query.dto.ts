import { IsOptional, IsString, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/**
 * GET /api/posts のクエリパラメータ。
 * ページネーション(page, limit)は共通のPaginationQueryDtoを継承して再利用する(#73参照)。
 */
export class FindPostsQueryDto extends PaginationQueryDto {
  /** 聖地IDでの絞り込み(任意) */
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @IsOptional()
  @IsUUID()
  mountainId?: string;

  /** エリア(都道府県等)での絞り込み(任意) */
  @IsOptional()
  @IsString()
  area?: string;

  /** ユーザーIDでの絞り込み(任意) */
  @IsOptional()
  @IsString()
  userId?: string;
}
