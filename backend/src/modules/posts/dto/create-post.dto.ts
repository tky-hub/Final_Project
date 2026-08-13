import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreatePostLocationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  prefecture!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  normalizedName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  formattedAddress!: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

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
  /** 既存聖地へ投稿する場合のID。未登録候補ではlocationを指定する。 */
  @IsOptional()
  @IsUUID()
  siteId?: string;

  /** 未登録候補を聖地として作成する場合の確定済み位置情報。 */
  @IsOptional()
  @ValidateNested()
  @Type(() => CreatePostLocationDto)
  location?: CreatePostLocationDto;

  /** ローカルストレージへ保存済みの写真URL（画像アップロードAPIの戻り値） */
  @IsString()
  @IsNotEmpty()
  photoUrl!: string;

  /** 投稿者自身の一言コメント(任意) */
  @IsOptional()
  @IsString()
  caption?: string;
}
