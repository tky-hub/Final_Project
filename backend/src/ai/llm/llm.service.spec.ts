import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { LlmService, LLM_PROVIDER } from './llm.service';

describe('LlmService', () => {
  let service: LlmService;
  let mockProvider: { callLLM: jest.Mock };
  let configValues: Record<string, string>;

  beforeEach(async () => {
    mockProvider = {
      callLLM: jest.fn(),
    };

    // LLM_TIMEOUT_MS・LLM_MAX_RETRIESを短めに設定し、テストの実行時間を短くする
    configValues = {
      LLM_TIMEOUT_MS: '100',
      LLM_MAX_RETRIES: '2',
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LlmService,
        { provide: LLM_PROVIDER, useValue: mockProvider },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => configValues[key],
          },
        },
      ],
    }).compile();

    service = module.get<LlmService>(LlmService);
  });

  it('プロバイダーが成功すれば、その結果をそのまま返す', async () => {
    mockProvider.callLLM.mockResolvedValue('生成されたテキスト');

    const result = await service.callLLM('こんにちは');

    expect(result).toBe('生成されたテキスト');
    expect(mockProvider.callLLM).toHaveBeenCalledTimes(1);
  });

  it('1回失敗しても、リトライして最終的に成功すれば結果を返す', async () => {
    mockProvider.callLLM
      .mockRejectedValueOnce(new Error('一時的なエラー'))
      .mockResolvedValueOnce('リトライ後に成功');

    const result = await service.callLLM('こんにちは');

    expect(result).toBe('リトライ後に成功');
    expect(mockProvider.callLLM).toHaveBeenCalledTimes(2);
  });

  it('リトライ上限まで失敗し続けたら、最後のエラーを投げる', async () => {
    mockProvider.callLLM.mockRejectedValue(new Error('恒久的なエラー'));

    await expect(service.callLLM('こんにちは')).rejects.toThrow('恒久的なエラー');
    // 1回目 + リトライ2回 = 合計3回呼ばれる
    expect(mockProvider.callLLM).toHaveBeenCalledTimes(3);
  });

  it('入力不正などの4xxは再試行しない', async () => {
    const error = Object.assign(new Error('invalid request'), { status: 400 });
    mockProvider.callLLM.mockRejectedValue(error);

    await expect(service.callLLM('こんにちは')).rejects.toThrow('invalid request');
    expect(mockProvider.callLLM).toHaveBeenCalledTimes(1);
  });

  it('タイムアウト時間を超えたら、タイムアウトエラーになる', async () => {
    // 200ms待ってから成功する(タイムアウト設定100msより長い)プロバイダーを模擬
    mockProvider.callLLM.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve('遅い応答'), 200)),
    );

    await expect(service.callLLM('こんにちは')).rejects.toThrow('タイムアウトしました');
  }, 10000);
});
