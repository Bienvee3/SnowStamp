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
    readonly properties: { readonly code: string };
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
 * for a world map. Areas without an ISO code (disputed territories) are left out.
 */
export function countryOutlines(
  features: readonly NaturalEarthFeature[],
  tolerance = SIMPLIFY_TOLERANCE_DEG,
  decimals = COORDINATE_DECIMALS,
): CountryOutlines {
  const outlines: CountryOutlines["features"][number][] = [];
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
      outlines.push({
        type: "Feature",
        id: lower,
        properties: { code: lower },
        geometry: { type: "MultiPolygon", coordinates: reduced },
      });
    }
  }
  outlines.sort((a, b) => a.id.localeCompare(b.id));
  return { type: "FeatureCollection", attribution: NATURAL_EARTH_ATTRIBUTION, features: outlines };
}
