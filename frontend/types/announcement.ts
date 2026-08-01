// frontend/types/announcement.ts

/**
 * お知らせ（announcements）関連の型定義
 *
 * ここで扱う「お知らせ」は、通行止め・火災・噴火・増水など
 * 「現地に行けなくなる／危険がある」ことを知らせる情報のみ。
 * 運営からの一般的なお知らせ（新機能公開、メンテナンス案内等）は対象外。
 *
 * title は場所（mountainIdに紐づく山・エリアの名称）、
 * content はその場所で起きている内容を短い一言で表す（例：「火災」「通行止め」「増水」）。
 * 詳しい説明文はここには持たせず、出典元（sourceUrl）へのリンクから確認してもらう。
 * 画面には「title content」の形で1行に表示する（例：「成田山 火災」）。
 */
export interface Announcement {
  id: string;
  /** 場所の名称。mountainId に紐づく山・エリア名（例：「成田山」「○○川」） */
  title: string;
  /** その場所で起きている内容を表す短い一言（例：「火災」「通行止め」「増水」） */
  content: string;
  /** 紐づく山ID。特定の山に紐づかない広域情報の場合は null */
  mountainId: string | null;
  /** ISO 8601形式の公開日時（例: "2026-07-20T09:00:00Z"） */
  publishedAt: string;
  /** 情報源の名称（例: "気象庁", "国土交通省", "〇〇県"）。出典明記に使用 */
  source: string;
  /** 情報源の詳細ページURL。詳しい内容はここへのリンクから確認してもらう */
  sourceUrl: string;
}

/**
 * 共通エラーレスポンス形式（api-design.md 5章）
 * {
 *   "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] }
 * }
 */
export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown[];
  };
}
