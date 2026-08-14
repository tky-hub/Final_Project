import { Prisma } from '../../generated/prisma/client';
import type { MountainTagCode, PublicTransportAccess } from '../../seed/seed-data';

export const MAX_ROUND_TRIP_MINUTES = 7 * 24 * 60;

export interface RecommendationDataRequirements {
  maxRoundTripMinutes?: number;
  dayTrip?: boolean;
  publicTransport?: boolean;
  features?: MountainTagCode[];
}

export interface RecommendationDataCandidate {
  searchAttributes: {
    roundTripMinutes: number | null;
    dayTripSuitable: boolean | null;
    publicTransportAccess: PublicTransportAccess | null;
  } | null;
  tags: Array<{ tagCode: string }>;
}

export function buildRecommendationDataWhere(
  requirements: RecommendationDataRequirements,
): Prisma.MountainWhereInput {
  const attributes: Prisma.MountainSearchAttributesWhereInput = {
    roundTripMinutes: { not: null },
    dayTripSuitable: { not: null },
    publicTransportAccess: { not: null },
  };

  if (requirements.maxRoundTripMinutes !== undefined) {
    attributes.roundTripMinutes = { not: null, lte: requirements.maxRoundTripMinutes };
  }
  if (requirements.dayTrip) attributes.dayTripSuitable = true;
  if (requirements.publicTransport) {
    attributes.publicTransportAccess = { in: ['good', 'limited'] };
  }

  return {
    searchAttributes: { is: attributes },
    AND: (requirements.features ?? []).map((tagCode) => ({
      tags: { some: { tagCode } },
    })),
  };
}

export function matchesRecommendationDataRequirements(
  candidate: RecommendationDataCandidate,
  requirements: RecommendationDataRequirements,
): boolean {
  const attributes = candidate.searchAttributes;
  if (
    !attributes ||
    attributes.roundTripMinutes === null ||
    attributes.dayTripSuitable === null ||
    attributes.publicTransportAccess === null
  ) {
    return false;
  }
  if (
    requirements.maxRoundTripMinutes !== undefined &&
    attributes.roundTripMinutes > requirements.maxRoundTripMinutes
  ) {
    return false;
  }
  if (requirements.dayTrip && !attributes.dayTripSuitable) return false;
  if (
    requirements.publicTransport &&
    !(['good', 'limited'] as PublicTransportAccess[]).includes(attributes.publicTransportAccess)
  ) {
    return false;
  }

  const tags = new Set(candidate.tags.map(({ tagCode }) => tagCode));
  return (requirements.features ?? []).every((tagCode) => tags.has(tagCode));
}
