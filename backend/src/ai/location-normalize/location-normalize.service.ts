import { Injectable } from '@nestjs/common';
import { LlmService } from '../llm/llm.service';

/**
 * 投稿時に入力された「都道府県＋聖地名称」の表記ゆれを吸収・正規化する。
 *
 * 【役割の範囲・重要】
 * 座標マッピングの入力形式は「都道府県＋聖地名称」という構造化された
 * 2項目にすでに確定している（AI設計書3-0章）。そのためAIの役割は
 * 「自由文からの地名抽出」ではなく、あくまで「表記ゆれの吸収」に限定される。
 * 例）「たかおさん」「高尾」「高尾山（東京都）」→「高尾山」に正規化する程度。
 *
 * 正規化した結果をそのままGoogle Maps Geocoding APIへの検索クエリに使う
 * （location-resolve.service.ts参照）。
 */
@Injectable()
export class LocationNormalizeService {
  constructor(private readonly llmService: LlmService) {}

  /**
   * 都道府県＋聖地名称を受け取り、ジオコーディングに適した
   * 正規化済みの地名テキストを返す。
   */
  async normalize(prefecture: string, placeName: string): Promise<string> {
    const system =
      'あなたは日本の地名の表記ゆれを整える校正者です。' +
      '入力された地名の呼称・略称・ひらがな表記等を、' +
      '一般的に使われる正式名称に変換してください。' +
      '出力は正規化後の地名のみを1行で返し、説明や前置きは一切含めないでください。' +
      '正規化すべき点が無い場合は、入力をそのまま返してください。';

    const prompt = `都道府県: ${prefecture}\n聖地名称: ${placeName}`;

    const result = await this.llmService.callLLM(prompt, system);

    // AIが余計な説明を付け足してしまった場合の保険として、前後の空白・改行を除去する。
    // 万が一空文字が返ってきた場合は、正規化前の入力をそのままフォールバックとして使う
    // （表記ゆれ吸収は「あれば嬉しい」補助機能であり、これが失敗して
    // ジオコーディング自体が止まってしまうのは避けたいため）
    const normalized = result.trim();
    return normalized.length > 0 ? normalized : placeName;
  }
}
