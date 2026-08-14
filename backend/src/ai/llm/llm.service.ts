import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LlmCallOptions, LlmProvider } from './llm-provider.interface';

/** DIコンテナに登録する際のトークン名(プロバイダーの実体を差し替え可能にするため) */
export const LLM_PROVIDER = 'LLM_PROVIDER';

/**
 * アプリ全体から呼び出される、LLM呼び出しの唯一の窓口(ファサード)。
 * 呼び出し側は「今どのプロバイダーが使われているか」を意識する必要がなく、
 * 常に callLLM() を呼ぶだけでよい(AI設計書6-2章の抽象化方針に対応)。
 *
 * リトライ・タイムアウトの制御もここに集約する(プロバイダーごとに重複させない)。
 */
@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly defaultTimeoutMs: number;
  private readonly maxRetries: number;

  constructor(
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
    private readonly configService: ConfigService,
  ) {
    this.defaultTimeoutMs = Number(this.configService.get<string>('LLM_TIMEOUT_MS') ?? 10000);
    this.maxRetries = Number(this.configService.get<string>('LLM_MAX_RETRIES') ?? 2);
  }

  /**
   * LLMを呼び出す。タイムアウト・一時的なエラー時のリトライを内包する。
   * @param prompt ユーザー側の入力(指示内容)
   * @param system システムプロンプト(役割・トーンの指定。省略可)
   * @param options 生成パラメータ(タイムアウトの上書き等)
   */
  async callLLM(prompt: string, system?: string, options?: LlmCallOptions): Promise<string> {
    const timeoutMs = options?.timeoutMs ?? this.defaultTimeoutMs;

    let lastError: unknown;
    let attempts = 0;

    // 最初の1回 + リトライ回数分、合計 (maxRetries + 1) 回まで試行する
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      attempts = attempt + 1;
      try {
        return await this.callWithTimeout(prompt, system, options, timeoutMs);
      } catch (error) {
        lastError = error;
        const isLastAttempt = attempt === this.maxRetries;

        if (isLastAttempt || !this.isRetryable(error)) {
          break;
        }

        // 指数バックオフ(1回目失敗→1秒待つ、2回目失敗→2秒待つ、のように間隔を空けてリトライ)
        const backoffMs = 1000 * Math.pow(2, attempt);
        this.logger.warn(
          `LLM呼び出しに失敗しました(${attempt + 1}回目)。${backoffMs}ms後にリトライします: ${String(error)}`,
        );
        await this.sleep(backoffMs);
      }
    }

    this.logger.error(`LLM呼び出しが${attempts}回失敗しました`, String(lastError));
    throw lastError instanceof Error ? lastError : new Error('LLM呼び出しに失敗しました');
  }

  /** タイムアウト付きでプロバイダーを呼び出す */
  private async callWithTimeout(
    prompt: string,
    system: string | undefined,
    options: LlmCallOptions | undefined,
    timeoutMs: number,
  ): Promise<string> {
    return Promise.race([
      this.provider.callLLM(prompt, system, options),
      new Promise<string>((_, reject) =>
        setTimeout(
          () => reject(new Error(`LLM呼び出しがタイムアウトしました(${timeoutMs}ms)`)),
          timeoutMs,
        ),
      ),
    ]);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /** 入力・認証などの4xxは再試行せず、タイムアウト・競合・レート制限・5xxだけ再試行する。 */
  private isRetryable(error: unknown): boolean {
    if (!error || typeof error !== 'object' || !('status' in error)) return true;
    const status = (error as { status?: unknown }).status;
    if (typeof status !== 'number') return true;
    return status === 408 || status === 409 || status === 429 || status >= 500;
  }
}
