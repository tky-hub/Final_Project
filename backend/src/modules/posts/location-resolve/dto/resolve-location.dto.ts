import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * 座標マッピングAPI（POST /api/posts/location/resolve）のリクエストDTO。
 *
 * 【背景】
 * 2026/7/14認識合わせMTGで、入力形式は「都道府県＋聖地名称」の
 * 構造化された2項目に確定している（自由入力のテキスト全体を
 * AIが解析するわけではない）。AI設計書3-0章参照。
 */
export class ResolveLocationDto {
  /** 都道府県名（例：「東京都」「北海道」）。ユーザーがプルダウン等で選択した値を想定 */
  @IsNotEmpty({ message: '都道府県は必須です' })
  @IsString()
  @MaxLength(10)
  prefecture!: string;

  /** 聖地名称（例：「高尾山」「薬王院」）。ユーザーが自由入力したテキスト */
  @IsNotEmpty({ message: '聖地名称は必須です' })
  @IsString()
  @MaxLength(100)
  placeName!: string;
}
