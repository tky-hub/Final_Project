export type FavoriteMountain = {
  mountainId: string;
  mountainName: string;
};

export type FavoritesResponse = {
  favorites: FavoriteMountain[];
  count: number;
};

export type RelatedSacredPlace = {
  id: string;
  name: string;
};

export type RelatedSacredPlacesResponse = {
  sites: RelatedSacredPlace[];
  count: number;
};
