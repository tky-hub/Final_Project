import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LlmService, LLM_PROVIDER } from './llm.service';
import { OpenAiProvider } from './providers/openai.provider';
import { AnthropicProvider } from './providers/anthropic.provider';

/**
 * LLM呼び出し抽象化レイヤーのモジュール(#74)。
 *
 * 環境変数 LLM_PROVIDER の値によって、実際にDIコンテナへ登録する
 * プロバイダーの実装(OpenAI / Anthropic)を切り替える。
 * 呼び出し側(他のモジュール)は LlmService だけをDIすればよく、
 * どのプロバイダーが使われているかを意識する必要がない。
 */
@Module({
  imports: [ConfigModule],
  providers: [
    LlmService,
    OpenAiProvider,
    AnthropicProvider,
    {
      provide: LLM_PROVIDER,
      useFactory: (
        configService: ConfigService,
        openAiProvider: OpenAiProvider,
        anthropicProvider: AnthropicProvider,
      ) => {
        const providerName = configService.get<string>('LLM_PROVIDER') ?? 'openai';

        switch (providerName) {
          case 'anthropic':
            return anthropicProvider;
          case 'openai':
          default:
            return openAiProvider;
        }
      },
      inject: [ConfigService, OpenAiProvider, AnthropicProvider],
    },
  ],
  exports: [LlmService],
})
export class LlmModule {}
