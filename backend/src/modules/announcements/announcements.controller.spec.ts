import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsController } from './announcements.controller';
import { AnnouncementsService } from './announcements.service';

describe('AnnouncementsController', () => {
  it('公開お知らせ一覧をサービスから返す', async () => {
    const announcements = [{ id: 'announcement-1', title: '運営からのお知らせ' }];
    const findPublished = jest.fn().mockResolvedValue(announcements);
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnnouncementsController],
      providers: [{ provide: AnnouncementsService, useValue: { findPublished } }],
    }).compile();

    const controller = module.get(AnnouncementsController);

    await expect(controller.findAll()).resolves.toEqual(announcements);
    expect(findPublished).toHaveBeenCalledTimes(1);
  });
});
