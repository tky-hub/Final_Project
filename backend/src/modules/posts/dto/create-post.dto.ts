import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

/**
 * POST /api/posts のリクエストボディ。
 *
 * 【設計メモ】
 * 登録・公開済みの山IDまたは聖地IDをもとに投稿を作成する。
 * UI設計書②3-5「おすすめ装備(選択式・自由入力)機能は設計から削除した」の
 * 方針により、装備関連の項目は持たない。
 * また①0-6の確定事項により、投稿へのコメント機能(他ユーザーからの返信)は
 * 廃止済みのため、captionは投稿者本人の一言のみを受け取る。
 */
export class CreatePostDto {
  /** 登録済み聖地へ投稿する場合のID。 */
  @IsOptional()
  @IsUUID()
  siteId?: string;

  /** 登録済みの山へ投稿する場合のID。siteIdとの同時指定は不可。 */
  @IsOptional()
  @IsUUID()
  mountainId?: string;

  /** ローカルストレージへ保存済みの写真URL（画像アップロードAPIの戻り値） */
  @IsString()
  @IsNotEmpty()
  photoUrl!: string;

  /** 投稿者自身の一言コメント(任意) */
  @IsOptional()
  @IsString()
  caption?: string;
}
