/**
 * LLM呼び出しの共通オプション。
 * プロバイダー(OpenAI/Anthropic等)が変わっても、呼び出し側は
 * このオプションだけを意識すればよいようにする。
 */
export interface LlmCallOptions {
  /** 生成する最大トークン数 */
  maxTokens?: number;
  /** 出力のランダム性(0〜1程度を想定。低いほど決定的) */
  temperature?: number;
  /** タイムアウト時間(ミリ秒) */
  timeoutMs?: number;
  /** 推論モデルの推論量。条件抽出など軽量処理ではminimalを使用する */
  reasoningEffort?: 'none' | 'minimal' | 'low' | 'medium' | 'high';
  /** プロバイダーが対応している場合に厳密なJSON Schema出力を要求する */
  responseSchema?: {
    name: string;
    schema: Record<string, unknown>;
  };
}

/**
 * 各LLMプロバイダー(OpenAI／将来のAnthropic等)が実装すべき共通インターフェース。
 * 呼び出し側(サービス層)はこのインターフェースにのみ依存し、
 * 具体的なプロバイダーの実装詳細(SDKの違い等)を意識しない設計にする。
 *
 * 【移行を見据えた設計方針】(AI設計書6-2章)
 * ・プロンプトは特定モデルの書き方に寄せすぎない
 * ・呼び出し部分は抽象化レイヤーを挟み、プロバイダーを差し替え可能にする
 */
export interface LlmProvider {
  /**
   * LLMを呼び出し、生成されたテキストを返す。
   * @param prompt ユーザー側の入力(指示内容)
   * @param system システムプロンプト(役割・トーンの指定。省略可)
   * @param options 生成パラメータ
   */
  callLLM(prompt: string, system?: string, options?: LlmCallOptions): Promise<string>;
}
