import { ConfigService } from '@nestjs/config';
import { OpenAiProvider } from './openai.provider';

describe('OpenAiProvider', () => {
  it('APIキー未設定でも構築でき、実際の呼び出し時にエラーにする', async () => {
    const configService = {
      get: (key: string) => (key === 'OPENAI_MODEL' ? 'gpt-5-nano' : undefined),
    } as ConfigService;

    const provider = new OpenAiProvider(configService);

    await expect(provider.callLLM('test')).rejects.toThrow('OPENAI_API_KEY が設定されていません');
  });
});
