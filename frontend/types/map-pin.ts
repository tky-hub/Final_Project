// frontend/types/map-pin.ts
type MapPinBase = {
  id: string;
  name: string;
  prefecture: string;
  lat: number;
  lng: number;
  siteIds: string[];
  thumbnailUrl: string | null;
  isSeed: boolean;
  authorId: string | null;
};

export type MapPin =
  | (MapPinBase & {
      kind: 'mountain';
      mountainId: string;
      elevation: number;
      siteId: string | null;
    })
  | (MapPinBase & {
      kind: 'sacred-site';
      mountainId: string | null;
      elevation: null;
      siteId: string;
    });
