import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { PrismaService } from '../../../prisma/prisma.service';
import { CategoryResponseDto } from '../dto/sacred-place-response.dto';

/**
 * GET /api/categories（3-1節 #5）
 * フィルタボタン用のカテゴリ一覧。件数が少なく単純な取得のみのため、
 * 専用のServiceは作らずController内で直接Prismaを呼んでいる
 */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOkResponse({ type: CategoryResponseDto, isArray: true })
  findAll() {
    return this.prisma.category.findMany({
      select: { id: true, name: true, sortOrder: true },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
