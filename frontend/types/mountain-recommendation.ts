export type RecommendationDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type RecommendationSeason = 'spring' | 'summer' | 'autumn' | 'winter';
export type PublicTransportRequirement = 'required' | 'not_required';
export type PublicTransportAccess = 'good' | 'limited' | 'none';
export type RecommendationFeature = 'autumn_leaves' | 'scenic_view';
export type SacredSiteType = 'anime' | 'drama' | 'shrine' | 'temple';

export type RecommendationConditions = {
  area: string | null;
  difficulty: RecommendationDifficulty | null;
  season: RecommendationSeason | null;
  minElevation: number | null;
  maxElevation: number | null;
  maxRoundTripMinutes: number | null;
  dayTrip: boolean | null;
  publicTransport: PublicTransportRequirement | null;
  features: RecommendationFeature[];
  sacredSiteTypes: SacredSiteType[];
  workTitle: string | null;
  hasSacredSites: boolean | null;
};

export type RecommendationReference = {
  sourceType: string;
  title?: string;
  sourceUrl: string;
  verifiedAt: string;
};

export type MountainRecommendation = {
  mountainId: string;
  mountainName: string;
  matchedConditions: string[];
  facts: {
    prefecture: string;
    elevation: number | null;
    difficulty: string | null;
    recommendedSeason: string | null;
    roundTripMinutes: number | null;
    dayTripSuitable: boolean | null;
    publicTransportAccess: PublicTransportAccess | null;
    publicTransportNotes: string | null;
    featureTags: string[];
    verifiedAt: string | null;
    sources: RecommendationReference[];
  };
  reason: string;
  sacredPlaces: Array<{
    id: string;
    name: string;
    type: SacredSiteType | null;
    workTitle: string | null;
    officialReferences: RecommendationReference[];
  }>;
};

export type RecommendationFallbackReason =
  'CONDITIONS_INSUFFICIENT' | 'NO_MATCHES' | 'AI_SERVICE_UNAVAILABLE' | 'AI_TIMEOUT';

export type MountainRecommendationResponse = {
  interpretedConditions: RecommendationConditions | null;
  recommendations: MountainRecommendation[];
  fallback: {
    useNormalSearch: true;
    reason: RecommendationFallbackReason;
    keyword: string;
    endpoint: string;
  } | null;
  disclaimer: string;
};
