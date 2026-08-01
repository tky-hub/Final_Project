import { Test, TestingModule } from '@nestjs/testing';
import { LocationNormalizeService } from './location-normalize.service';
import { LlmService } from '../llm/llm.service';

describe('LocationNormalizeService', () => {
  let service: LocationNormalizeService;
  let llmService: jest.Mocked<LlmService>;

  beforeEach(async () => {
    // LlmService は実際のLLM(OpenAI等)を呼び出すため、単体テストではモック化する
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationNormalizeService,
        {
          provide: LlmService,
          useValue: { callLLM: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(LocationNormalizeService);
    llmService = module.get(LlmService);
  });

  it('都道府県と聖地名称をプロンプトに含めてLLMを呼び出す', async () => {
    llmService.callLLM.mockResolvedValue('高尾山');

    await service.normalize('東京都', 'たかおさん');

    // system(役割指定)とprompt(入力データ)の両方が渡っていることを確認
    // eslint-disable-next-line @typescript-eslint/unbound-method -- jest.Mockedの既知の誤検知
    expect(llmService.callLLM).toHaveBeenCalledWith(
      '都道府県: 東京都\n聖地名称: たかおさん',
      expect.stringContaining('表記ゆれ'),
    );
  });

  it('LLMの返答から前後の空白・改行を除去して返す', async () => {
    // AIが余計な改行や空白を付け足してしまうケースを想定
    llmService.callLLM.mockResolvedValue('\n  高尾山  \n');

    const result = await service.normalize('東京都', 'たかおさん');

    expect(result).toBe('高尾山');
  });

  it('正規化すべき点が無い場合、入力をそのまま返す', async () => {
    // プロンプト上「正規化すべき点が無い場合は入力をそのまま返す」と指示しているケース
    llmService.callLLM.mockResolvedValue('高尾山');

    const result = await service.normalize('東京都', '高尾山');

    expect(result).toBe('高尾山');
  });

  it('LLMが空文字を返した場合、正規化前の入力(placeName)にフォールバックする', async () => {
    // 表記ゆれ吸収は補助機能のため、これが失敗してもジオコーディング自体は
    // 止めたくない、という設計意図の分岐を確認する（location-normalize.service.ts参照）
    llmService.callLLM.mockResolvedValue('');

    const result = await service.normalize('東京都', '高尾山');

    expect(result).toBe('高尾山');
  });

  it('LLMが空白のみを返した場合も、正規化前の入力にフォールバックする', async () => {
    llmService.callLLM.mockResolvedValue('   ');

    const result = await service.normalize('東京都', '高尾山');

    expect(result).toBe('高尾山');
  });
});
