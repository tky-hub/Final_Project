import { Status } from '@googlemaps/google-maps-services-js';
import { GoogleMapsClient } from './google-maps.client';
import { AppException } from '../../../../common/exceptions/app-exception';

// @googlemaps/google-maps-services-js の Client クラスをモック化する。
// 実際にGoogleへリクエストを送らず、geocode()メソッドの戻り値だけを制御する
const mockGeocode = jest.fn();
jest.mock('@googlemaps/google-maps-services-js', () => {
  const actual = jest.requireActual<typeof import('@googlemaps/google-maps-services-js')>(
    '@googlemaps/google-maps-services-js',
  );
  return {
    ...actual,
    Client: jest.fn().mockImplementation(() => ({
      geocode: mockGeocode,
    })),
  };
});

describe('GoogleMapsClient', () => {
  const originalEnv = process.env.GOOGLE_MAPS_API_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GOOGLE_MAPS_API_KEY = 'dummy-api-key-for-test';
  });

  afterAll(() => {
    process.env.GOOGLE_MAPS_API_KEY = originalEnv;
  });

  it('APIキーが未設定の場合、AppException(500)を投げる', async () => {
    process.env.GOOGLE_MAPS_API_KEY = '';
    const client = new GoogleMapsClient();

    await expect(client.geocode('東京都 高尾山')).rejects.toThrow(AppException);
  });

  it('Google側がOKを返した場合、候補地点の配列に変換して返す', async () => {
    mockGeocode.mockResolvedValue({
      data: {
        status: Status.OK,
        results: [
          {
            formatted_address: '日本、〒193-0844 東京都八王子市高尾町 高尾山',
            geometry: { location: { lat: 35.6254126, lng: 139.2437385 } },
          },
        ],
      },
    });
    const client = new GoogleMapsClient();

    const result = await client.geocode('東京都 高尾山');

    expect(result).toEqual([
      {
        formattedAddress: '日本、〒193-0844 東京都八王子市高尾町 高尾山',
        lat: 35.6254126,
        lng: 139.2437385,
      },
    ]);
  });

  it('Google側がZERO_RESULTS(該当なし)を返した場合、空配列を返す(エラーにしない)', async () => {
    mockGeocode.mockResolvedValue({
      data: { status: Status.ZERO_RESULTS, results: [] },
    });
    const client = new GoogleMapsClient();

    const result = await client.geocode('存在しない地名12345');

    expect(result).toEqual([]);
  });

  it('Google側が想定外の異常ステータスを返した場合も、空配列を返す', async () => {
    mockGeocode.mockResolvedValue({
      data: { status: Status.OVER_QUERY_LIMIT, results: [] },
    });
    const client = new GoogleMapsClient();

    const result = await client.geocode('東京都 高尾山');

    expect(result).toEqual([]);
  });

  it('Google API呼び出し自体が失敗した場合、AppException(500)を投げる', async () => {
    mockGeocode.mockRejectedValue(new Error('ネットワークエラー'));
    const client = new GoogleMapsClient();

    await expect(client.geocode('東京都 高尾山')).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  it('複数件の候補地点がある場合、絞り込まずに全件返す', async () => {
    mockGeocode.mockResolvedValue({
      data: {
        status: Status.OK,
        results: [
          {
            formatted_address: '神奈川県相模原市緑区 城山',
            geometry: { location: { lat: 35.583, lng: 139.264 } },
          },
          {
            formatted_address: '静岡県静岡市 城山',
            geometry: { location: { lat: 34.976, lng: 138.383 } },
          },
        ],
      },
    });
    const client = new GoogleMapsClient();

    const result = await client.geocode('城山');

    expect(result).toHaveLength(2);
  });
});
