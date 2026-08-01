import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const MYPAGE_THREAD_STATUSES = ['open', 'closed', 'deleted'] as const;
export type MypageThreadStatus = (typeof MYPAGE_THREAD_STATUSES)[number];

export class FindMypageThreadsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(MYPAGE_THREAD_STATUSES)
  status?: MypageThreadStatus;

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
