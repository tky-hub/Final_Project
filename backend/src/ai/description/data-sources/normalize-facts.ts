import { WikidataFact } from './wikidata.client';
import { BunkazaiFact } from './bunkazai-webgis.client';

/**
 * Wikidata・文化財総覧WebGISから取得した事実情報を、
 * AI生成プロンプトに渡すための共通フォーマットに正規化する。
 *
 * 【設計意図】
 * AI（LLM）に渡す際、情報源ごとのデータ形式の違いを意識させたくないため、
 * ここで1つの「箇条書きテキスト」に統合してしまう（#81のプロンプト
 * 組み立てで、このテキストをそのまま埋め込む想定）。
 */
export interface NormalizedFacts {
  /** 箇条書き形式の事実情報（AIへのプロンプトにそのまま埋め込める） */
  factsText: string;
  /** 情報源が1件も見つからなかったか */
  isEmpty: boolean;
}

export function normalizeFacts(
  wikidata: WikidataFact | null,
  bunkazai: BunkazaiFact[],
): NormalizedFacts {
  const lines: string[] = [];

  if (wikidata) {
    if (wikidata.description) lines.push(`概要: ${wikidata.description}`);
    if (wikidata.inception) lines.push(`成立・建立: ${wikidata.inception}`);
    if (wikidata.location) lines.push(`所在地: ${wikidata.location}`);
    if (wikidata.elevation !== null) lines.push(`標高: ${wikidata.elevation}m`);
  }

  for (const fact of bunkazai) {
    if (fact.designationType) lines.push(`文化財指定: ${fact.designationType}`);
    if (fact.description) lines.push(`文化財概要: ${fact.description}`);
  }

  return {
    factsText: lines.join('\n'),
    isEmpty: lines.length === 0,
  };
}
