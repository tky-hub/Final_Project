import { GUARDS_METADATA } from '@nestjs/common/constants';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { FindMemoriesQueryDto } from './dto/find-memories-query.dto';
import { MypageController } from './mypage.controller';

describe('MypageController memories', () => {
  const mypageService = {};
  const withdrawalService = {};
  const memoriesService = {
    findAll: jest.fn(),
    getSummary: jest.fn(),
  };
  const controller = new MypageController(
    mypageService as never,
    withdrawalService as never,
    memoriesService as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('マイページ全体をBetter Auth認証で保護する', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, MypageController) as unknown[];
    expect(guards).toContain(BetterAuthGuard);
  });

  it('任意のユーザーIDを受け取らず認証セッションのIDで記録を取得する', async () => {
    const query = new FindMemoriesQueryDto();
    memoriesService.findAll.mockResolvedValue({ items: [] });

    await controller.getMemories('session-user-id', query);

    expect(memoriesService.findAll).toHaveBeenCalledWith('session-user-id', query);
  });

  it('認証セッションのIDでサマリーを取得する', async () => {
    memoriesService.getSummary.mockResolvedValue({ recordCount: 0 });

    await controller.getMemoriesSummary('session-user-id');

    expect(memoriesService.getSummary).toHaveBeenCalledWith('session-user-id');
  });
});
