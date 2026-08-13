import { IsIn, IsOptional, Matches } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const MEMORY_SORT_ORDERS = ['desc', 'asc'] as const;
export type MemorySortOrder = (typeof MEMORY_SORT_ORDERS)[number];

export class FindMemoriesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'yearMonthはYYYY-MM形式で指定してください',
  })
  yearMonth?: string;

  @IsOptional()
  @IsIn(MEMORY_SORT_ORDERS)
  sort: MemorySortOrder = 'desc';
}
