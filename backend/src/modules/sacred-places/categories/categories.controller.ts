import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

/**
 * GET /api/categories（3-1節 #5）
 * フィルタボタン用のカテゴリ一覧。件数が少なく単純な取得のみのため、
 * 専用のServiceは作らずController内で直接Prismaを呼んでいる
 */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
    });
  }
}
