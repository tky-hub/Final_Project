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
  aliases: string[];
  sourceUrl: string | null;
  verifiedAt: string | null;
  isPublished: boolean;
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
  nameKana: string | null;
  aliases: string[];
  prefecture: string;
  categoryId: string;
  category: Pick<AdminCategory, 'id' | 'name'>;
  mountainId: string | null;
  mountain: { id: string; name: string } | null;
  description: string | null;
  annictWorkId: string | null;
  latitude: number;
  longitude: number;
  sourceUrl: string | null;
  verifiedAt: string | null;
  isPublished: boolean;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminPlaceRegistrationRequest = {
  id: string;
  placeType: 'mountain' | 'sacred_site';
  name: string;
  prefecture: string;
  referenceUrl: string | null;
  note: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string | null;
  createdAt: string;
  requester: { id: string; name: string; email: string };
  approvedMountain: { id: string; name: string } | null;
  approvedSite: { id: string; name: string } | null;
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
  | 'id'
  | 'sacredPlaceCount'
  | 'createdAt'
  | 'updatedAt'
  | 'sourceUrl'
  | 'verifiedAt'
  | 'aliases'
  | 'isPublished'
> & {
  searchAttributes: MountainSearchAttributes;
  aliases?: string[];
  isPublished?: boolean;
};

export type SacredPlaceInput = Omit<
  AdminSacredPlace,
  | 'id'
  | 'category'
  | 'mountain'
  | 'createdAt'
  | 'updatedAt'
  | 'nameKana'
  | 'aliases'
  | 'sourceUrl'
  | 'verifiedAt'
  | 'isPublished'
> & {
  nameKana?: string | null;
  aliases?: string[];
  sourceUrl?: string | null;
  verifiedAt?: string | null;
  isPublished?: boolean;
};
