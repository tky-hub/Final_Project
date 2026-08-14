import { SeedData, seedData, validateSeedData } from './seed-data';
import { hyakumeizan } from './expanded-seed-data';

function cloneSeedData(): SeedData {
  return structuredClone(seedData);
}

describe('MVP seed data', () => {
  it('contains complete and valid AI recommendation data for every seeded mountain', () => {
    expect(() => validateSeedData()).not.toThrow();
    expect(seedData.mountains).toHaveLength(118);
    expect(seedData.mountains.every(({ recommendationEligible }) => recommendationEligible)).toBe(
      true,
    );
    expect(
      seedData.mountains.every(
        ({ searchAttributes }) =>
          searchAttributes.roundTripMinutes !== null &&
          searchAttributes.dayTripSuitable !== null &&
          searchAttributes.publicTransportAccess !== null &&
          searchAttributes.sourceUrl.length > 0 &&
          searchAttributes.verifiedAt.length > 0,
      ),
    ).toBe(true);
    expect(
      new Set(
        seedData.mountains.map(({ searchAttributes }) => searchAttributes.publicTransportAccess),
      ),
    ).toEqual(new Set(['good', 'limited', 'none']));
  });

  it('contains the curated Excel dataset without duplicating Takao or Tsukuba', () => {
    expect(seedData.mountains).toHaveLength(118);
    expect(seedData.sacredSites).toHaveLength(42);
    expect(seedData.mountains.filter(({ name }) => name === '高尾山')).toHaveLength(1);
    expect(seedData.mountains.filter(({ name }) => name === '筑波山')).toHaveLength(1);
    expect(seedData.sacredSites.filter(({ mountainId }) => mountainId === null)).toHaveLength(5);
  });

  it('contains all 100 Hyakumeizan with one public dataset reference each', () => {
    expect(hyakumeizan).toHaveLength(100);
    expect(new Set(hyakumeizan.map(([name]) => name)).size).toBe(100);

    const references = seedData.mountainReferences.filter(
      ({ sourceType }) => sourceType === 'public_dataset',
    );
    expect(references).toHaveLength(100);
    expect(new Set(references.map(({ mountainId }) => mountainId)).size).toBe(100);
  });

  it('registers all official Yama no Susume mountains as mountains and sacred sites', () => {
    const mountainReferences = seedData.mountainReferences.filter(
      ({ sourceType }) => sourceType === 'anime_official',
    );
    expect(mountainReferences).toHaveLength(16);
    expect(seedData.sacredSiteReferences).toHaveLength(16);
    expect(
      seedData.sacredSites.filter(({ name }) => name.startsWith('ヤマノススメ公式登場地・')),
    ).toHaveLength(16);
    expect(
      mountainReferences.every(({ sourceUrl }) =>
        ['https://yamanosusume-ns.com/', 'https://www.yamanosusume.com/'].some((origin) =>
          sourceUrl.startsWith(origin),
        ),
      ),
    ).toBe(true);
  });

  it('rejects unsupported feature tags', () => {
    const data = cloneSeedData();
    data.mountains[0].tags[0].tagCode = 'snow' as never;

    expect(() => validateSeedData(data)).toThrow('unsupported tagCode');
  });

  it('rejects a mountain without structured attributes', () => {
    const data = cloneSeedData();
    data.mountains[0].searchAttributes = undefined as never;

    expect(() => validateSeedData(data)).toThrow('missing search attributes');
  });

  it('rejects incomplete attributes on a recommendation target', () => {
    const data = cloneSeedData();
    data.mountains[0].searchAttributes.dayTripSuitable = null;

    expect(() => validateSeedData(data)).toThrow('incomplete AI recommendation attributes');
  });

  it('rejects duplicate mountain tags', () => {
    const data = cloneSeedData();
    data.mountains[0].tags.push(structuredClone(data.mountains[0].tags[0]));

    expect(() => validateSeedData(data)).toThrow('duplicate mountain tag');
  });

  it('rejects an invalid verification timestamp', () => {
    const data = cloneSeedData();
    data.mountains[0].searchAttributes.verifiedAt = 'not-a-date';

    expect(() => validateSeedData(data)).toThrow('must be a valid timestamp');
  });

  it('rejects a mountain without equipment', () => {
    const data = cloneSeedData();
    const mountainId = data.mountains[0].id;
    data.mountainEquipment = data.mountainEquipment.filter(
      (item) => item.mountainId !== mountainId,
    );

    expect(() => validateSeedData(data)).toThrow('missing mountain equipment');
  });
});
