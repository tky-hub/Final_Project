import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateMountainDto } from './mountain-write.dto';
import { CreateSacredPlaceDto } from './sacred-place-write.dto';

const pastDate = '2026-08-10T00:00:00.000Z';

function validMountain() {
  return {
    name: '高尾山',
    nameKana: 'たかおさん',
    prefecture: '東京都',
    elevation: 599,
    difficulty: 'beginner',
    recommendedSeason: '春・秋',
    latitude: 35.6251,
    longitude: 139.2436,
    searchAttributes: {
      roundTripMinutes: 240,
      dayTripSuitable: true,
      publicTransportAccess: 'good',
      publicTransportNotes: '高尾山口駅から徒歩',
      sourceUrl: 'https://example.com/route',
      verifiedAt: pastDate,
    },
    featureTags: [
      {
        tagCode: 'scenic_view',
        sourceUrl: 'https://example.com/view',
        verifiedAt: pastDate,
      },
    ],
  };
}

describe('admin places DTOs', () => {
  it('accepts a mountain with required search attributes and allowed tags', async () => {
    const dto = plainToInstance(CreateMountainDto, validMountain());
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects missing search attributes and featureTags', async () => {
    const input = validMountain() as Record<string, unknown>;
    delete input.searchAttributes;
    delete input.featureTags;
    const errors = await validate(plainToInstance(CreateMountainDto, input));

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['searchAttributes', 'featureTags']),
    );
  });

  it('rejects out-of-range route time, unsupported transport and future verification', async () => {
    const input = validMountain();
    input.searchAttributes.roundTripMinutes = 1441;
    input.searchAttributes.publicTransportAccess = 'unknown';
    input.searchAttributes.verifiedAt = '2999-01-01T00:00:00.000Z';
    const errors = await validate(plainToInstance(CreateMountainDto, input));

    expect(
      errors.find((error) => error.property === 'searchAttributes')?.children,
    ).not.toHaveLength(0);
  });

  it('rejects unsupported and duplicate mountain tags', async () => {
    const input = validMountain();
    input.featureTags = [
      ...input.featureTags,
      {
        tagCode: 'scenic_view',
        sourceUrl: 'https://example.com/duplicate',
        verifiedAt: pastDate,
      },
      {
        tagCode: 'snow',
        sourceUrl: 'https://example.com/snow',
        verifiedAt: pastDate,
      },
    ];
    const errors = await validate(plainToInstance(CreateMountainDto, input));

    expect(errors.find((error) => error.property === 'featureTags')).toBeDefined();
  });

  it('rejects invalid sacred-place coordinates, URL and foreign-key format', async () => {
    const dto = plainToInstance(CreateSacredPlaceDto, {
      name: '聖地',
      prefecture: '東京都',
      categoryId: 'not-a-uuid',
      mountainId: 'also-not-a-uuid',
      latitude: 91,
      longitude: -181,
      thumbnailUrl: 'javascript:alert(1)',
    });
    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['categoryId', 'mountainId', 'latitude', 'longitude', 'thumbnailUrl']),
    );
  });
});
