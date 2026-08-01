import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

/**
 * POST /api/posts のリクエストボディ。
 *
 * 【設計メモ】
 * location/resolve(#75)で確定した座標・聖地IDをもとに投稿を作成する。
 * UI設計書②3-5「おすすめ装備(選択式・自由入力)機能は設計から削除した」の
 * 方針により、装備関連の項目は持たない。
 * また①0-6の確定事項により、投稿へのコメント機能(他ユーザーからの返信)は
 * 廃止済みのため、captionは投稿者本人の一言のみを受け取る。
 */
export class CreatePostDto {
  /** location/resolveで確定した聖地ID */
  @IsUUID()
  @IsNotEmpty()
  siteId!: string;

  /** アップロード済み写真のURL(#77の画像アップロードAPIで先にS3保存し、そのURLを渡す想定) */
  @IsString()
  @IsNotEmpty()
  photoUrl!: string;

  /** 投稿者自身の一言コメント(任意) */
  @IsOptional()
  @IsString()
  caption?: string;
}
