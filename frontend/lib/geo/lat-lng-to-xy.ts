// frontend/lib/geo/lat-lng-to-xy.ts

type ReferencePoint = {
  name: string;
  lat: number;
  lng: number;
  // イラスト地図（map.png、1408×768px）上のピクセル位置
  x: number;
  y: number;
};

const CONTROL_POINTS: ReferencePoint[] = [
  { name: 'wakkanai', lat: 45.52291, lng: 141.9366, x: 980, y: 78 },
  { name: 'yonaguni', lat: 24.44944, lng: 122.93361, x: 98, y: 731 },
  { name: 'inubosaki', lat: 35.705, lng: 140.8712, x: 1025, y: 290 },
  { name: 'daisetsuzan', lat: 43.6636, lng: 142.8548, x: 1035, y: 141 },
  { name: 'tsukuba', lat: 36.2254, lng: 140.1067, x: 926, y: 390 }, // 筑波山
  { name: 'takao', lat: 35.6325, lng: 139.2699, x: 907, y: 439 },
  { name: 'aso', lat: 32.8835, lng: 131.0971, x: 434, y: 536 },
  { name: 'tokyotower', lat: 35.658636, lng: 139.745407, x: 874, y: 440 },
  { name: 'fuji', lat: 35.360776, lng: 138.727299, x: 830, y: 402 },
  { name: 'hirosakijo', lat: 40.604155, lng: 140.463771, x: 939, y: 229 }, // 弘前城
  { name: 'akiyoshidai', lat: 34.25169, lng: 131.302426, x: 467, y: 410 }, // 秋吉台
  { name: 'onamiike', lat: 31.922443, lng: 130.850268, x: 367, y: 522 }, // 大浪池
];

// Delaunay三角形分割の結果（Python/scipyで事前計算し、固定値として埋め込み）
const TRIANGLES: [number, number, number][] = [
  [0, 9, 3],
  [10, 9, 0],
  [8, 9, 10],
  [6, 8, 10],
  [8, 6, 11],
  [6, 10, 1],
  [11, 6, 1],
  [9, 2, 3],
  [2, 11, 1],
  [2, 8, 11],
  [4, 2, 9],
  [2, 7, 8],
  [4, 7, 2],
  [7, 5, 8],
  [5, 7, 4],
  [8, 5, 9],
  [5, 4, 9],
];

const MAP_IMAGE_WIDTH = 1408;
const MAP_IMAGE_HEIGHT = 768;

type XY = { x: number; y: number };

function barycentric(
  lat: number,
  lng: number,
  p0: ReferencePoint,
  p1: ReferencePoint,
  p2: ReferencePoint,
): [number, number, number] | null {
  const denom = (p1.lat - p2.lat) * (p0.lng - p2.lng) + (p2.lng - p1.lng) * (p0.lat - p2.lat);
  if (denom === 0) return null;

  const w0 = ((p1.lat - p2.lat) * (lng - p2.lng) + (p2.lng - p1.lng) * (lat - p2.lat)) / denom;
  const w1 = ((p2.lat - p0.lat) * (lng - p2.lng) + (p0.lng - p2.lng) * (lat - p2.lat)) / denom;
  const w2 = 1 - w0 - w1;

  return [w0, w1, w2];
}

function fallbackAffine(lat: number, lng: number): XY {
  const [p1, p2, p3] = [CONTROL_POINTS[0], CONTROL_POINTS[1], CONTROL_POINTS[2]];
  const denom = (p2.lng - p1.lng) * (p3.lat - p1.lat) - (p3.lng - p1.lng) * (p2.lat - p1.lat);

  const a = ((p2.x - p1.x) * (p3.lat - p1.lat) - (p3.x - p1.x) * (p2.lat - p1.lat)) / denom;
  const b = ((p3.x - p1.x) * (p2.lng - p1.lng) - (p2.x - p1.x) * (p3.lng - p1.lng)) / denom;
  const c = p1.x - a * p1.lng - b * p1.lat;

  const d = ((p2.y - p1.y) * (p3.lat - p1.lat) - (p3.y - p1.y) * (p2.lat - p1.lat)) / denom;
  const e = ((p3.y - p1.y) * (p2.lng - p1.lng) - (p2.y - p1.y) * (p3.lng - p1.lng)) / denom;
  const f = p1.y - d * p1.lng - e * p1.lat;

  return { x: a * lng + b * lat + c, y: d * lng + e * lat + f };
}

function latLngToPixelXY(lat: number, lng: number): XY {
  let best: { score: number; w: [number, number, number]; tri: [number, number, number] } | null =
    null;

  for (const tri of TRIANGLES) {
    const [i0, i1, i2] = tri;
    const p0 = CONTROL_POINTS[i0];
    const p1 = CONTROL_POINTS[i1];
    const p2 = CONTROL_POINTS[i2];
    const bary = barycentric(lat, lng, p0, p1, p2);
    if (!bary) continue;

    const score = Math.min(bary[0], bary[1], bary[2]);
    if (!best || score > best.score) {
      best = { score, w: bary, tri };
    }
  }

  if (best && best.score > -0.5) {
    const [i0, i1, i2] = best.tri;
    const [w0, w1, w2] = best.w;
    const p0 = CONTROL_POINTS[i0];
    const p1 = CONTROL_POINTS[i1];
    const p2 = CONTROL_POINTS[i2];
    return {
      x: w0 * p0.x + w1 * p1.x + w2 * p2.x,
      y: w0 * p0.y + w1 * p1.y + w2 * p2.y,
    };
  }

  return fallbackAffine(lat, lng);
}

export function latLngToXY(lat: number, lng: number): XY {
  const { x, y } = latLngToPixelXY(lat, lng);
  return {
    x: (x / MAP_IMAGE_WIDTH) * 100,
    y: (y / MAP_IMAGE_HEIGHT) * 100,
  };
}
