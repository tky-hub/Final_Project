import { Injectable, Logger } from '@nestjs/common';

/**
 * Wikidataから取得した、聖地・山に関する基本情報。
 * AI設計書3-3章「イ. 公式データベース限定（RAG方式）」に対応。
 */
export interface WikidataFact {
  /** WikidataのアイテムID（例: Q11229830） */
  qid: string;
  /** ラベル（項目名） */
  label: string;
  /** 説明文（Wikidataの簡易説明） */
  description: string | null;
  /** 建立年・成立年など（あれば） */
  inception: string | null;
  /** 所在地（都道府県等） */
  location: string | null;
  /** 標高（山の場合） */
  elevation: number | null;
}

/**
 * Wikidata SPARQLエンドポイントが返すJSONレスポンスの型。
 * 必要な項目のみを最小限定義する。
 */
interface SparqlBindingValue {
  value: string;
}

interface SparqlBinding {
  item: SparqlBindingValue;
  itemLabel?: SparqlBindingValue;
  itemDescription?: SparqlBindingValue;
  inception?: SparqlBindingValue;
  locationLabel?: SparqlBindingValue;
  elevation?: SparqlBindingValue;
}

interface SparqlResponse {
  results: {
    bindings: SparqlBinding[];
  };
}

/**
 * Wikidata SPARQLエンドポイントを呼び出すクライアント。
 *
 * 【設計方針】
 * 個別のQIDを事前にハードコードするのではなく、日本語ラベルで
 * 検索するクエリにしている。#79で決まる対象リスト（15〜20件）の
 * 名称をそのまま渡せば動く汎用的な実装にするため。
 *
 * 【同名の項目が複数ヒットする場合】
 * 「高尾山」のように同名の山が複数の都道府県に存在するケースがある
 * （例：東京都八王子市の高尾山、大分県大分市の高尾山）。
 * prefectureも一緒に渡し、Wikidata側の所在地情報と照合して
 * 絞り込む（完全一致しない場合は、最初のヒットを暫定的に採用し、
 * ログに警告を出す。運営レビュー時に人手で確認する想定）。
 */
@Injectable()
export class WikidataClient {
  private readonly logger = new Logger(WikidataClient.name);
  private readonly endpoint = 'https://query.wikidata.org/sparql';

  async fetchFacts(name: string, prefecture: string): Promise<WikidataFact | null> {
    const query = this.buildQuery(name);

    try {
      const url = `${this.endpoint}?query=${encodeURIComponent(query)}&format=json`;
      const response = await fetch(url, {
        headers: {
          // WikidataはUser-Agent未指定のリクエストを制限することがあるため明示する
          'User-Agent': 'MeguriMusubi/1.0 (sacred-site description generator)',
          Accept: 'application/sparql-results+json',
        },
      });

      if (!response.ok) {
        this.logger.warn(`Wikidata SPARQLが異常ステータスを返しました: ${response.status}`);
        return null;
      }

      const data = (await response.json()) as SparqlResponse;
      const bindings = data.results?.bindings ?? [];

      if (bindings.length === 0) {
        this.logger.warn(`Wikidataに該当項目が見つかりませんでした: ${name}`);
        return null;
      }

      // 複数ヒットした場合、prefectureの文字列が所在地ラベルに含まれるものを優先する
      const matched: SparqlBinding =
        bindings.find((b) => b.locationLabel?.value.includes(prefecture)) ?? bindings[0];

      if (matched !== bindings[0]) {
        this.logger.log(`複数候補から都道府県で絞り込みました: ${name}(${prefecture})`);
      } else if (bindings.length > 1) {
        this.logger.warn(
          `${name}が複数件ヒットし、都道府県での絞り込みができなかったため最初の候補を暫定採用しました。運営レビュー時に要確認。`,
        );
      }

      return {
        qid: matched.item.value.replace('http://www.wikidata.org/entity/', ''),
        label: matched.itemLabel?.value ?? name,
        description: matched.itemDescription?.value ?? null,
        inception: matched.inception?.value ?? null,
        location: matched.locationLabel?.value ?? null,
        elevation: this.parseElevation(matched.elevation?.value),
      };
    } catch (error) {
      this.logger.error(
        'Wikidata SPARQL呼び出しに失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      return null;
    }
  }

  /**
   * Wikidataの標高値を安全に数値化する。
   * 想定外の文字列（単位付き・空文字等）が来た場合、Number()はNaNを
   * 返すが、NaN !== null は true になるため後続のnullチェックを
   * すり抜けてしまう。有限数でなければnullとして扱う。
   */
  private parseElevation(value: string | undefined): number | null {
    if (value === undefined) {
      return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }


  /**
   * 日本語ラベルで項目を検索し、成立年(P571)・所在地(P131)・標高(P2044)・
   * 説明を取得するSPARQLクエリを組み立てる。
   */
  private buildQuery(name: string): string {
    // name内のダブルクォートはSPARQLインジェクション対策としてエスケープする
    const escapedName = name.replace(/"/g, '\\"');

    return `
      SELECT ?item ?itemLabel ?itemDescription ?inception ?locationLabel ?elevation WHERE {
        ?item rdfs:label "${escapedName}"@ja.
        OPTIONAL { ?item wdt:P571 ?inception. }
        OPTIONAL { ?item wdt:P131 ?location. }
        OPTIONAL { ?item wdt:P2044 ?elevation. }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "ja". }
      }
      LIMIT 5
    `;
  }
}
