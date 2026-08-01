import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Client, GeocodeResult, Status } from '@googlemaps/google-maps-services-js';
import { AppException } from '../../../../common/exceptions/app-exception';
import { ErrorCode } from '../../../../common/constants/error-code.enum';

/**
 * Geocoding API（地名テキスト→座標変換）の結果を、
 * アプリ内で使う形に絞り込んだ型。
 *
 * 【WGS84について・①とのすり合わせ済み】
 * Google Maps PlatformのGeocoding APIはWGS84（decimal degrees）で
 * 緯度経度を返すのが標準。DB保存時も変換せずそのまま使う想定
 * （API設計書3章参照）。
 */
export interface GeocodedCandidate {
  /** Googleが認識した正式な住所表記（候補選択時にユーザーへ見せる補助情報） */
  formattedAddress: string;
  /** 緯度（WGS84・decimal degrees） */
  lat: number;
  /** 経度（WGS84・decimal degrees） */
  lng: number;
}

/**
 * Google Maps Platform（Geocoding API）を呼び出すクライアント。
 *
 * 【役割の範囲】
 * ④の役割はあくまで「地名テキスト→座標変換」のみ（API設計書3章）。
 * 地図の見た目の表示（ピン描画）はGoogle Maps Platformを使わず、
 * ①担当によるイラストマップ方式を採用しているため、このクライアントは
 * 表示系の機能を一切持たない。
 */
@Injectable()
export class GoogleMapsClient {
  private readonly logger = new Logger(GoogleMapsClient.name);
  private readonly client = new Client({});
  private readonly apiKey = process.env.GOOGLE_MAPS_API_KEY ?? '';

  /**
   * 住所テキスト（都道府県＋聖地名称を組み合わせたもの）から
   * 候補座標を取得する。
   *
   * 【候補が複数返る理由】
   * 同名の聖地が複数の都道府県・エリアに存在するケースを想定し、
   * Google側が複数のマッチ結果を返すことがある。要件定義書11章の方針
   * （「候補地が複数ある場合はユーザーに選択させ、AIによる自動確定は
   * 行わない」）に従い、ここでは候補を絞り込まず全件返す。
   */
  async geocode(query: string): Promise<GeocodedCandidate[]> {
    if (!this.apiKey) {
      // APIキー未設定は実装ミス・環境構築ミスであり、ユーザー起因のエラーではないため
      // ユーザー向けにはVALIDATION_ERRORではなく内部エラーとして扱う
      this.logger.error('GOOGLE_MAPS_API_KEY が設定されていません');
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }

    try {
      const response = await this.client.geocode({
        params: {
          address: query,
          key: this.apiKey,
          // 日本国内の結果に絞り込み、海外の同名地名が紛れ込むのを防ぐ
          region: 'jp',
          language: 'ja',
        },
      });

      if (response.data.status !== Status.OK) {
        // ZERO_RESULTS（該当なし）はエラーではなく「候補0件」として扱う。
        // それ以外（OVER_QUERY_LIMIT等）は本当の異常なのでログに残す
        if (response.data.status !== Status.ZERO_RESULTS) {
          this.logger.warn(`Geocoding APIが異常ステータスを返しました: ${response.data.status}`);
        }
        return [];
      }

      return response.data.results.map((result: GeocodeResult) => ({
        formattedAddress: result.formatted_address,
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
      }));
    } catch (error) {
      this.logger.error(
        'Geocoding API呼び出しに失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }
  }
}
