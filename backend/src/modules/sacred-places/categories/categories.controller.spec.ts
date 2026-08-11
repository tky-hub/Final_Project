import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller';
import { PrismaService } from '../../../prisma/prisma.service';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let findMany: jest.Mock;

  beforeEach(async () => {
    findMany = jest.fn().mockResolvedValue([]);
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: PrismaService,
          // category.findManyだけ呼べればいいので、最低限の偽物を用意する
          useValue: { category: { findMany } },
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('DBのカテゴリIDをsortOrder順で返す', async () => {
    await controller.findAll();

    expect(findMany).toHaveBeenCalledWith({
      select: { id: true, name: true, sortOrder: true },
      orderBy: { sortOrder: 'asc' },
    });
  });
});
