import {
  buildRecommendationDataWhere,
  matchesRecommendationDataRequirements,
  RecommendationDataCandidate,
} from './recommendation-data';

const completeCandidate: RecommendationDataCandidate = {
  searchAttributes: {
    roundTripMinutes: 240,
    dayTripSuitable: true,
    publicTransportAccess: 'limited',
  },
  tags: [{ tagCode: 'autumn_leaves' }, { tagCode: 'scenic_view' }],
};

describe('AI recommendation data source', () => {
  it('uses structured attributes and requires every requested tag in the DB query', () => {
    expect(
      buildRecommendationDataWhere({
        maxRoundTripMinutes: 300,
        dayTrip: true,
        publicTransport: true,
        features: ['autumn_leaves', 'scenic_view'],
      }),
    ).toEqual({
      searchAttributes: {
        is: {
          roundTripMinutes: { not: null, lte: 300 },
          dayTripSuitable: true,
          publicTransportAccess: { in: ['good', 'limited'] },
        },
      },
      AND: [
        { tags: { some: { tagCode: 'autumn_leaves' } } },
        { tags: { some: { tagCode: 'scenic_view' } } },
      ],
    });
  });

  it('excludes test data without a structured attribute record', () => {
    expect(
      matchesRecommendationDataRequirements(
        { ...completeCandidate, searchAttributes: null },
        { dayTrip: true },
      ),
    ).toBe(false);
  });

  it('excludes test data without a requested tag', () => {
    expect(
      matchesRecommendationDataRequirements(
        { ...completeCandidate, tags: [{ tagCode: 'autumn_leaves' }] },
        { features: ['autumn_leaves', 'scenic_view'] },
      ),
    ).toBe(false);
  });

  it('accepts complete data that satisfies all structured requirements', () => {
    expect(
      matchesRecommendationDataRequirements(completeCandidate, {
        maxRoundTripMinutes: 300,
        dayTrip: true,
        publicTransport: true,
        features: ['autumn_leaves', 'scenic_view'],
      }),
    ).toBe(true);
  });
});
