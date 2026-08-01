import { Injectable, Logger } from '@nestjs/common';

/**
 * 文化財総覧WebGIS（奈良文化財研究所）から取得した文化財情報。
 * AI設計書3-3章参照。
 */
export interface BunkazaiFact {
  /** 文化財名称 */
  name: string;
  /** 指定区分（例：国指定史跡、都道府県指定 等） */
  designationType: string | null;
  /** 所在地 */
  location: string | null;
  /** 概要・解説文 */
  description: string | null;
}

/**
 * 文化財総覧WebGISのレスポンス形式（仮）。
 * 【要検証】実際のAPI仕様確認後、正式なレスポンス構造に差し替える。
 */
interface BunkazaiApiItem {
  name?: string;
  designation_type?: string;
  location?: string;
  description?: string;
}

interface BunkazaiApiResponse {
  results?: BunkazaiApiItem[];
}

/**
 * 文化財総覧WebGIS（https://heritagemap.nabunken.go.jp/）からのデータ取得を担当するクライアント。
 *
 * 【要検証・要確認】
 * 2026/7/28時点で、本APIの正式なエンドポイント仕様（URL・パラメータ形式・
 * レスポンス形式）を公式ドキュメントから確認できなかった。CSV出力機能を
 * 持つ類似サービス（国指定文化財等データベース: kunishitei.bunka.go.jp）も
 * 存在するため、実際に使用するサービス・取得方式は要チーム確認。
 * 現時点ではインターフェース（fetchFacts()の入出力）のみ確定させ、
 * 内部実装は実際のAPI仕様確認後に差し替える前提で仮実装している。
 */
@Injectable()
export class BunkazaiWebgisClient {
  private readonly logger = new Logger(BunkazaiWebgisClient.name);

  // TODO: 実際のエンドポイントURLに差し替える（要API仕様確認）
  private readonly endpoint = 'https://heritagemap.nabunken.go.jp/api/search';

  async fetchFacts(name: string, prefecture: string): Promise<BunkazaiFact[]> {
    try {
      const url = `${this.endpoint}?q=${encodeURIComponent(name)}&pref=${encodeURIComponent(prefecture)}`;
      const response = await fetch(url);

      if (!response.ok) {
        this.logger.warn(`文化財総覧WebGISが異常ステータスを返しました: ${response.status}`);
        return [];
      }

      const data = (await response.json()) as BunkazaiApiResponse;

      // TODO: 実際のレスポンス形式に合わせてマッピングを修正する
      const results = data.results ?? [];

      return results.map((item) => ({
        name: item.name ?? name,
        designationType: item.designation_type ?? null,
        location: item.location ?? null,
        description: item.description ?? null,
      }));
    } catch (error) {
      this.logger.error(
        '文化財総覧WebGIS呼び出しに失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      return [];
    }
  }
}
