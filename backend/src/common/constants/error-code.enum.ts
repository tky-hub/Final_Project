/** APIエラーレスポンスの `error.code` に使うエラーコード一覧。 */

export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR' /** バリデーションエラー */,
  UNAUTHORIZED = 'UNAUTHORIZED' /** 未認証（未ログイン状態でログイン必須の操作をした場合） */,
  FORBIDDEN = 'FORBIDDEN' /** 権限がない */,
  NOT_FOUND = 'NOT_FOUND' /** リソースが見つからない */,
  CONFLICT = 'CONFLICT' /** リソースの競合 */,
  THREAD_NOT_FOUND = 'THREAD_NOT_FOUND' /** スレッドが見つからない */,
  COMMENT_NOT_FOUND = 'COMMENT_NOT_FOUND' /** コメントが見つからない */,
  MOUNTAIN_NOT_FOUND = 'MOUNTAIN_NOT_FOUND' /** 山が見つからない */,
  REPORT_TARGET_NOT_FOUND = 'REPORT_TARGET_NOT_FOUND' /** 通報対象が見つからない */,
  USER_PROFILE_NOT_FOUND = 'USER_PROFILE_NOT_FOUND' /** 公開プロフィールが見つからない */,
  RATE_LIMITED = 'RATE_LIMITED' /** リクエスト回数の上限超過 */,
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR' /** 内部サーバーエラー */,
}
