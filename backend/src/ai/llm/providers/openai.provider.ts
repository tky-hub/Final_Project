import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { LlmCallOptions, LlmProvider } from '../llm-provider.interface';

/**
 * OpenAI(GPT-5-nano)を使ったLlmProviderの実装。
 * 開発初期はこちらを利用し、将来的にAnthropicProviderへの切り替えを想定している(AI設計書6-2章)。
 */
@Injectable()
export class OpenAiProvider implements LlmProvider {
  private readonly logger = new Logger(OpenAiProvider.name);
  private readonly client?: OpenAI;
  private readonly defaultModel: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.client = new OpenAI({ apiKey });
    }

    this.defaultModel = this.configService.get<string>('OPENAI_MODEL') ?? 'gpt-5-nano';
  }

  async callLLM(prompt: string, system?: string, options?: LlmCallOptions): Promise<string> {
    if (!this.client) {
      throw new Error('OPENAI_API_KEY が設定されていません(.envを確認してください)');
    }

    const response = await this.client.chat.completions.create({
      model: this.defaultModel,
      messages: [
        ...(system ? [{ role: 'system' as const, content: system }] : []),
        { role: 'user' as const, content: prompt },
      ],
      max_completion_tokens: options?.maxTokens,
      temperature: options?.temperature,
      reasoning_effort: options?.reasoningEffort,
      response_format: options?.responseSchema
        ? {
            type: 'json_schema',
            json_schema: {
              name: options.responseSchema.name,
              strict: true,
              schema: options.responseSchema.schema,
            },
          }
        : undefined,
    });

    const choice = response.choices[0];
    const content = choice?.message?.content;
    if (!content) {
      this.logger.error(
        `OpenAIから空のレスポンスが返却されました(finish_reason=${choice?.finish_reason ?? 'unknown'})`,
      );
      throw new Error('OpenAIから有効な応答が得られませんでした');
    }

    return content;
  }
}
