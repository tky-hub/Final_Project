import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * GET /api/map/pins のクエリパラメータ。
 *
 * 【bounding boxについて】
 * 地図の表示範囲(矩形)を、北東(northEast)・南西(southWest)の
 * 緯度経度2点で指定する方式。地図をスクロール・ズームするたびに、
 * 表示中の範囲だけピンを取得することで、全件取得を避ける。
 */
export class FindMapPinsQueryDto {
  /** 山名・聖地名・都道府県等での絞り込み */
  @ApiPropertyOptional({ description: '山名、聖地名、都道府県等を検索する', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string;

  /** 聖地カテゴリIDでの絞り込み */
  @ApiPropertyOptional({ description: '聖地カテゴリID' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  /** bounding box: 北東の緯度(任意。指定する場合は4項目セットで必須) */
  @ApiPropertyOptional({ description: 'bounding box: 北東の緯度', example: 36.0 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  neLat?: number;

  /** bounding box: 北東の経度 */
  @ApiPropertyOptional({ description: 'bounding box: 北東の経度', example: 140.0 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  neLng?: number;

  /** bounding box: 南西の緯度 */
  @ApiPropertyOptional({ description: 'bounding box: 南西の緯度', example: 35.0 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  swLat?: number;

  /** bounding box: 南西の経度 */
  @ApiPropertyOptional({ description: 'bounding box: 南西の経度', example: 139.0 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  swLng?: number;

  /** 聖地IDでの絞り込み(任意) */
  @ApiPropertyOptional({ description: '聖地IDでの絞り込み' })
  @IsOptional()
  @IsUUID()
  siteId?: string;
}
