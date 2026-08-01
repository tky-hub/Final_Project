import { Test, TestingModule } from '@nestjs/testing';
import { SacredPlacesController } from './sacred-places.controller';
import { SacredPlacesService } from './sacred-places.service';

describe('SacredPlacesController', () => {
  let controller: SacredPlacesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SacredPlacesController],
      providers: [
        {
          provide: SacredPlacesService,
          // findAllだけ呼べればいいので、最低限の偽物を用意する
          useValue: { findAll: jest.fn().mockResolvedValue([]) },
        },
      ],
    }).compile();

    controller = module.get<SacredPlacesController>(SacredPlacesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
