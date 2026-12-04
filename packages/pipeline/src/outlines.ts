// Country outlines for the world map: Natural Earth 1:50m admin-0 countries (public domain), reduced to what a
// phone needs to draw and tap a country. Pure functions; the CLI in outlines-cli.ts downloads and writes the file.

export const NATURAL_EARTH_URL =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson";
export const NATURAL_EARTH_ATTRIBUTION = "Made with Natural Earth (public domain), 1:50m admin-0 countries";

/** Douglas-Peucker tolerance in degrees (about 1 km): finer than a country needs at world zoom. */
export const SIMPLIFY_TOLERANCE_DEG = 0.01;
/** Decimal places kept per coordinate (0.01 degree is about 1 km). */
export const COORDINATE_DECIMALS = 2;
const MIN_RING_POINTS = 4;

type Position = readonly [number, number];
type Ring = readonly Position[];

interface NaturalEarthFeature {
  readonly properties: { readonly ISO_A2_EH?: string };
  readonly geometry: { readonly type: string; readonly coordinates: unknown } | null;
}

export interface CountryOutlines {
  readonly type: "FeatureCollection";
  readonly attribution: string;
  readonly features: readonly {
    readonly type: "Feature";
    readonly id: string;
    readonly properties: { readonly code: string; readonly label: Position };
    readonly geometry: { readonly type: "MultiPolygon"; readonly coordinates: readonly (readonly Ring[])[] };
  }[];
}

function distanceToSegment([px, py]: Position, [ax, ay]: Position, [bx, by]: Position): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Douglas-Peucker on an open or closed line; keeps both ends. */
export function simplifyLine(points: Ring, tolerance: number): Ring {
  if (points.length <= 2) {
    return points;
  }
  const first = points[0] as Position;
  const last = points[points.length - 1] as Position;
  let farthest = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distanceToSegment(points[i] as Position, first, last);
    if (d > farthest) {
      farthest = d;
      index = i;
    }
  }
  if (farthest <= tolerance) {
    return [first, last];
  }
  const left = simplifyLine(points.slice(0, index + 1), tolerance);
  const right = simplifyLine(points.slice(index), tolerance);
  return [...left.slice(0, -1), ...right];
}

/** Grid steps per side when searching for a label point; refined once around the best cell. */
const LABEL_GRID_STEPS = 24;

function ringContains([x, y]: Position, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as Position;
    const [xj, yj] = ring[j] as Position;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function edgeDistance(point: Position, rings: readonly Ring[]): number {
  let nearest = Infinity;
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      nearest = Math.min(nearest, distanceToSegment(point, ring[i - 1] as Position, ring[i] as Position));
    }
  }
  return nearest;
}

/** Planar area of a ring in square degrees, enough to compare parts of one country. */
export function ringArea(ring: Ring): number {
  let twice = 0;
  for (let i = 1; i < ring.length; i++) {
    const [x1, y1] = ring[i - 1] as Position;
    const [x2, y2] = ring[i] as Position;
    twice += x1 * y2 - x2 * y1;
  }
  return Math.abs(twice) / 2;
}

/**
 * Where to write a country's name once: the point of its largest part farthest from any edge (inside the outer
 * ring, outside its holes), found on a grid and refined once. Falls back to the first vertex for degenerate shapes.
 */
export function labelPoint(polygons: readonly (readonly Ring[])[], decimals = COORDINATE_DECIMALS): Position {
  const largest = [...polygons].sort((a, b) => ringArea(b[0] ?? []) - ringArea(a[0] ?? []))[0] ?? [];
  const [outer, ...holes] = largest;
  const fallback = outer?.[0] ?? [0, 0];
  if (outer === undefined) {
    return fallback;
  }
  const isInside = (p: Position): boolean => ringContains(p, outer) && !holes.some((h) => ringContains(p, h));
  const search = (west: number, south: number, east: number, north: number): { point: Position; score: number } | null => {
    let best: { point: Position; score: number } | null = null;
    for (let i = 0; i <= LABEL_GRID_STEPS; i++) {
      for (let j = 0; j <= LABEL_GRID_STEPS; j++) {
        const point: Position = [west + ((east - west) * i) / LABEL_GRID_STEPS, south + ((north - south) * j) / LABEL_GRID_STEPS];
        if (isInside(point)) {
          const score = edgeDistance(point, largest);
          if (best === null || score > best.score) {
            best = { point, score };
          }
        }
      }
    }
    return best;
  };
  const xs = outer.map(([x]) => x);
  const ys = outer.map(([, y]) => y);
  const [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const coarse = search(west, south, east, north);
  if (coarse === null) {
    return fallback;
  }
  const [cellX, cellY] = [(east - west) / LABEL_GRID_STEPS, (north - south) / LABEL_GRID_STEPS];
  const [cx, cy] = coarse.point;
  const fine = search(cx - cellX, cy - cellY, cx + cellX, cy + cellY) ?? coarse;
  const factor = 10 ** decimals;
  return [Math.round(fine.point[0] * factor) / factor, Math.round(fine.point[1] * factor) / factor];
}

/** Simplified, rounded, closed ring without repeated points; null when too little is left to draw. */
export function reduceRing(ring: Ring, tolerance: number, decimals: number): Ring | null {
  const factor = 10 ** decimals;
  const round = (n: number): number => Math.round(n * factor) / factor;
  const rounded: Position[] = [];
  for (const [x, y] of simplifyLine(ring, tolerance)) {
    const point: Position = [round(x), round(y)];
    const previous = rounded[rounded.length - 1];
    if (previous === undefined || previous[0] !== point[0] || previous[1] !== point[1]) {
      rounded.push(point);
    }
  }
  const start = rounded[0];
  const end = rounded[rounded.length - 1];
  if (start !== undefined && end !== undefined && (start[0] !== end[0] || start[1] !== end[1])) {
    rounded.push(start);
  }
  return rounded.length >= MIN_RING_POINTS ? rounded : null;
}

/**
 * One MultiPolygon feature per country with a two-letter ISO code (lowercase, as the catalogue uses), simplified
 * for a world map. Areas without an ISO code (disputed territories) are left out. Natural Earth splits some
 * countries into several features (Australia and its external territories): they merge into one feature, so the
 * country has a single outline to tap and a single name.
 */
export function countryOutlines(
  features: readonly NaturalEarthFeature[],
  tolerance = SIMPLIFY_TOLERANCE_DEG,
  decimals = COORDINATE_DECIMALS,
): CountryOutlines {
  const partsByCode = new Map<string, Ring[][]>();
  for (const feature of features) {
    const code = feature.properties.ISO_A2_EH ?? "";
    if (!/^[A-Z]{2}$/.test(code) || feature.geometry === null) {
      continue;
    }
    const { type, coordinates } = feature.geometry;
    if (type !== "Polygon" && type !== "MultiPolygon") {
      throw new Error(`Unexpected geometry ${type} for ${code}`);
    }
    const polygons = (type === "Polygon" ? [coordinates] : coordinates) as Ring[][];
    const reduced = polygons
      .map(([outer, ...holes]) => {
        const shell = outer === undefined ? null : reduceRing(outer, tolerance, decimals);
        if (shell === null) {
          return null;
        }
        const keptHoles = holes.map((h) => reduceRing(h, tolerance, decimals)).filter((h): h is Ring => h !== null);
        return [shell, ...keptHoles];
      })
      .filter((p): p is Ring[] => p !== null);
    if (reduced.length > 0) {
      const lower = code.toLowerCase();
      partsByCode.set(lower, [...(partsByCode.get(lower) ?? []), ...reduced]);
    }
  }
  const outlines: CountryOutlines["features"][number][] = [...partsByCode].map(([code, parts]) => ({
    type: "Feature",
    id: code,
    properties: { code, label: labelPoint(parts, decimals) },
    geometry: { type: "MultiPolygon", coordinates: parts },
  }));
  outlines.sort((a, b) => a.id.localeCompare(b.id));
  return { type: "FeatureCollection", attribution: NATURAL_EARTH_ATTRIBUTION, features: outlines };
}
