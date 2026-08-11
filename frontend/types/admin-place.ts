export type PublicTransportAccess = 'good' | 'limited' | 'none';
export type MountainTagCode = 'autumn_leaves' | 'scenic_view';

export type MountainFeatureTag = {
  tagCode: MountainTagCode;
  sourceUrl: string;
  verifiedAt: string;
};

export type MountainSearchAttributes = {
  roundTripMinutes: number;
  dayTripSuitable: boolean;
  publicTransportAccess: PublicTransportAccess;
  publicTransportNotes: string | null;
  sourceUrl: string;
  verifiedAt: string;
};

export type AdminMountain = {
  id: string;
  name: string;
  nameKana: string;
  prefecture: string;
  elevation: number;
  difficulty: string | null;
  recommendedSeason: string | null;
  latitude: number;
  longitude: number;
  searchAttributes: MountainSearchAttributes | null;
  featureTags: MountainFeatureTag[];
  sacredPlaceCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminCategory = {
  id: string;
  name: string;
  sortOrder?: number;
};

export type AdminSacredPlace = {
  id: string;
  name: string;
  prefecture: string;
  categoryId: string;
  category: Pick<AdminCategory, 'id' | 'name'>;
  mountainId: string | null;
  mountain: { id: string; name: string } | null;
  description: string | null;
  annictWorkId: string | null;
  latitude: number;
  longitude: number;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DuplicateCandidate = {
  id: string;
  name: string;
  prefecture: string;
  latitude: number;
  longitude: number;
};

export type AdminPlaceWarning = {
  code: 'POSSIBLE_DUPLICATE';
  message: string;
  candidates: DuplicateCandidate[];
};

export type SaveResult<T> = {
  data: T;
  warnings: AdminPlaceWarning[];
};

export type MountainInput = Omit<
  AdminMountain,
  'id' | 'sacredPlaceCount' | 'createdAt' | 'updatedAt'
> & {
  searchAttributes: MountainSearchAttributes;
};

export type SacredPlaceInput = Omit<
  AdminSacredPlace,
  'id' | 'category' | 'mountain' | 'createdAt' | 'updatedAt'
>;
