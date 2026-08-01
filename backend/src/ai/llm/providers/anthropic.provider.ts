import { Injectable } from '@nestjs/common';
import { LlmCallOptions, LlmProvider } from '../llm-provider.interface';

/**
 * Claude Haikuを使ったLlmProviderの実装(雛形)。
 *
 * 【現時点のステータス】未実装。
 * AI設計書6-2章の方針により、開発初期はOpenAI(GPT-5-nano)を利用し、
 * 精度・コストの検証結果を踏まえてこちらへの移行を検討する。
 * インターフェース(LlmProvider)への準拠だけ先に確認しておくことで、
 * 実際の移行時にLlmService側の変更が不要であることを保証する。
 */
@Injectable()
export class AnthropicProvider implements LlmProvider {
  callLLM(_prompt: string, _system?: string, _options?: LlmCallOptions): Promise<string> {
    throw new Error(
      'AnthropicProviderは未実装です。LLM_PROVIDER=anthropic への切り替えはまだサポートされていません。',
    );
  }
}
