import { Test, TestingModule } from '@nestjs/testing';
import { LocationResolveService } from './location-resolve.service';
import { LocationNormalizeService } from '../../../ai/location-normalize/location-normalize.service';
import { GoogleMapsClient } from './geocoding/google-maps.client';

describe('LocationResolveService', () => {
  let service: LocationResolveService;
  let locationNormalizeService: jest.Mocked<LocationNormalizeService>;
  let googleMapsClient: jest.Mocked<GoogleMapsClient>;

  beforeEach(async () => {
    // LocationNormalizeService・GoogleMapsClient は外部（LLM・Google API）に
    // 依存しているため、単体テストでは本物を呼ばずモック化する
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationResolveService,
        {
          provide: LocationNormalizeService,
          useValue: { normalize: jest.fn() },
        },
        {
          provide: GoogleMapsClient,
          useValue: { geocode: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(LocationResolveService);
    locationNormalizeService = module.get(LocationNormalizeService);
    googleMapsClient = module.get(GoogleMapsClient);
  });

  it('正規化された地名でジオコーディングし、候補地点を1件返す', async () => {
    // 「たかおさん」→「高尾山」に正規化された、という想定
    locationNormalizeService.normalize.mockResolvedValue('高尾山');
    googleMapsClient.geocode.mockResolvedValue([
      {
        formattedAddress: '日本、〒193-0844 東京都八王子市高尾町 高尾山',
        lat: 35.6254126,
        lng: 139.2437385,
      },
    ]);

    const result = await service.resolve('東京都', 'たかおさん');

    // eslint-disable-next-line @typescript-eslint/unbound-method -- jest.Mockedの既知の誤検知
    expect(locationNormalizeService.normalize).toHaveBeenCalledWith('東京都', 'たかおさん');
    // eslint-disable-next-line @typescript-eslint/unbound-method -- jest.Mockedの既知の誤検知
    expect(googleMapsClient.geocode).toHaveBeenCalledWith('東京都 高尾山');

    expect(result).toEqual([
      {
        normalizedName: '高尾山',
        lat: 35.6254126,
        lng: 139.2437385,
        formattedAddress: '日本、〒193-0844 東京都八王子市高尾町 高尾山',
      },
    ]);
  });

  it('候補地点が複数ある場合、絞り込まずに全件返す（自動確定はしない）', async () => {
    // 要件定義書11章：AIによる自動確定は行わず、複数候補はそのままユーザーに選ばせる方針
    locationNormalizeService.normalize.mockResolvedValue('城山');
    googleMapsClient.geocode.mockResolvedValue([
      { formattedAddress: '神奈川県相模原市緑区 城山', lat: 35.583, lng: 139.264 },
      { formattedAddress: '静岡県静岡市 城山', lat: 34.976, lng: 138.383 },
      { formattedAddress: '滋賀県近江八幡市 城山', lat: 35.128, lng: 136.098 },
    ]);

    const result = await service.resolve('神奈川県', '城山');

    expect(result).toHaveLength(3);
    expect(result.map((c) => c.formattedAddress)).toEqual([
      '神奈川県相模原市緑区 城山',
      '静岡県静岡市 城山',
      '滋賀県近江八幡市 城山',
    ]);
  });

  it('ジオコーディングで候補が見つからない場合、空配列を返す', async () => {
    locationNormalizeService.normalize.mockResolvedValue('存在しない地名');
    googleMapsClient.geocode.mockResolvedValue([]);

    const result = await service.resolve('東京都', '存在しない地名');

    expect(result).toEqual([]);
  });
});
