import { Injectable } from '@nestjs/common';
import { LocationNormalizeService } from '../../../ai/location-normalize/location-normalize.service';
import { GoogleMapsClient, GeocodedCandidate } from './geocoding/google-maps.client';
import { LocationCandidateDto } from './dto/location-candidate.dto';

/**
 * 座標マッピングAPI（POST /api/posts/location/resolve）の中核ロジック。
 * 「都道府県＋聖地名称」→（AI正規化）→（ジオコーディング）→候補一覧、という
 * 一連の流れをここで組み立てる。
 */
@Injectable()
export class LocationResolveService {
  constructor(
    private readonly locationNormalizeService: LocationNormalizeService,
    private readonly googleMapsClient: GoogleMapsClient,
  ) {}

  async resolve(prefecture: string, placeName: string): Promise<LocationCandidateDto[]> {
    // 1. AIによる表記ゆれ吸収（例：「たかおさん」→「高尾山」）
    const normalizedName = await this.locationNormalizeService.normalize(prefecture, placeName);

    // 2. 正規化済みのテキストで検索クエリを組み立てる。
    //    都道府県も含めることで、同名地名の誤マッチを減らす
    const query = `${prefecture} ${normalizedName}`;

    // 3. Google Maps Platformでジオコーディング
    const candidates: GeocodedCandidate[] = await this.googleMapsClient.geocode(query);

    // 4. レスポンス用の形に変換して返す。
    //    候補が複数あってもここでは絞り込まない
    //    （要件定義書11章：AIによる自動確定は行わない方針）
    return candidates.map((candidate) => ({
      normalizedName,
      lat: candidate.lat,
      lng: candidate.lng,
      formattedAddress: candidate.formattedAddress,
    }));
  }
}
