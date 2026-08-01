import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const THREAD_VISIBLE_STATUSES = ['open', 'closed'] as const;
export type ThreadVisibleStatus = (typeof THREAD_VISIBLE_STATUSES)[number];

export class FindThreadsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string;

  @IsOptional()
  @IsIn(THREAD_VISIBLE_STATUSES)
  status?: ThreadVisibleStatus;

  @IsOptional()
  @IsUUID('4')
  mountainId?: string;

  @IsOptional()
  @IsDateString()
  createdFrom?: string;

  @IsOptional()
  @IsDateString()
  createdTo?: string;

  @IsOptional()
  @Type(() => Number)
  override page: number = 1;

  @IsOptional()
  @Type(() => Number)
  override limit: number = 20;
}
