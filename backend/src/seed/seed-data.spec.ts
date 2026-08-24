import { SeedData, seedData, validateSeedData } from './seed-data';
import { hyakumeizan } from './expanded-seed-data';
import { officialRouteResearch } from './official-route-data';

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
    expect(seedData.sacredSites).toHaveLength(44);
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

  it('completes the fixed 97-mountain official route research set without missing values', () => {
    expect(officialRouteResearch).toHaveLength(97);
    expect(new Set(officialRouteResearch.map(({ name }) => name)).size).toBe(97);

    const targetNames = new Set(officialRouteResearch.map(({ name }) => name));
    const targets = seedData.mountains.filter(({ name }) => targetNames.has(name));
    expect(targets).toHaveLength(97);
    expect(
      targets.every(({ searchAttributes: attributes }) =>
        [
          attributes.roundTripMinutes,
          attributes.dayTripSuitable,
          attributes.publicTransportAccess,
          attributes.publicTransportNotes,
          attributes.sourceUrl,
          attributes.verifiedAt,
        ].every((value) => value !== null && value !== ''),
      ),
    ).toBe(true);

    const officialRouteReferences = seedData.mountainReferences.filter(
      ({ sourceType }) => sourceType === 'official_route',
    );
    expect(officialRouteReferences).toHaveLength(97);
    expect(new Set(officialRouteReferences.map(({ mountainId }) => mountainId)).size).toBe(97);
    expect(
      targets.every((mountain) =>
        seedData.mountainEquipment.some(({ mountainId }) => mountainId === mountain.id),
      ),
    ).toBe(true);
  });

  it('reports zero missing route fields for the fixed research set', () => {
    const targetNames = new Set(officialRouteResearch.map(({ name }) => name));
    const targets = seedData.mountains.filter(({ name }) => targetNames.has(name));
    const missing = {
      roundTripMinutes: targets.filter(
        ({ searchAttributes }) => searchAttributes.roundTripMinutes === null,
      ).length,
      dayTripSuitable: targets.filter(
        ({ searchAttributes }) => searchAttributes.dayTripSuitable === null,
      ).length,
      publicTransportAccess: targets.filter(
        ({ searchAttributes }) => searchAttributes.publicTransportAccess === null,
      ).length,
      sourceUrl: targets.filter(({ searchAttributes }) => !searchAttributes.sourceUrl).length,
      verifiedAt: targets.filter(({ searchAttributes }) => !searchAttributes.verifiedAt).length,
    };
    console.info('Issue 23 missing route fields:', missing);
    expect(missing).toEqual({
      roundTripMinutes: 0,
      dayTripSuitable: 0,
      publicTransportAccess: 0,
      sourceUrl: 0,
      verifiedAt: 0,
    });
  });

  it('registers all official Yama no Susume mountains as mountains and sacred sites', () => {
    const mountainReferences = seedData.mountainReferences.filter(
      ({ sourceType }) => sourceType === 'anime_official',
    );
    expect(mountainReferences).toHaveLength(16);
    expect(
      seedData.sacredSiteReferences.filter(({ sourceType }) => sourceType === 'anime_official'),
    ).toHaveLength(16);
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

  it('registers the two official summit shrines as Mount Fuji sacred sites', () => {
    const mountFuji = seedData.mountains.find(({ name }) => name === '富士山');
    const shrineNames = new Set(['富士山本宮浅間大社奥宮', '久須志神社']);
    const summitShrines = seedData.sacredSites.filter(({ name }) => shrineNames.has(name));

    expect(mountFuji).toBeDefined();
    expect(summitShrines).toHaveLength(2);
    expect(
      summitShrines.every(
        ({ mountainId, categoryId, sacredSiteType, workTitle }) =>
          mountainId === mountFuji!.id &&
          categoryId === '10000000-0000-4000-8000-000000000001' &&
          sacredSiteType === 'shrine' &&
          workTitle === null,
      ),
    ).toBe(true);
    expect(
      seedData.sacredSiteReferences.filter(
        ({ siteId, sourceType }) =>
          summitShrines.some(({ id }) => id === siteId) && sourceType === 'shrine_official',
      ),
    ).toHaveLength(2);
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
