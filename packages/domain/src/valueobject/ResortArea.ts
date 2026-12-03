import { InvalidGeometryError } from "../exception/DomainError.js";
import { Coordinate } from "./Coordinate.js";

/** A closed ring: first and last coordinate are equal, at least 4 coordinates. */
export type Ring = readonly Coordinate[];

/** One polygon: an outer ring and zero or more holes. */
export interface Polygon {
  readonly outer: Ring;
  readonly holes: readonly Ring[];
}

const MIN_RING_LENGTH = 4;
const EARTH_RADIUS_KM = 6371.0088;

function validateRing(ring: Ring, label: string): void {
  if (ring.length < MIN_RING_LENGTH) {
    throw new InvalidGeometryError(`${label} needs at least ${MIN_RING_LENGTH} coordinates`);
  }
  const first = ring[0] as Coordinate;
  const last = ring[ring.length - 1] as Coordinate;
  if (!first.equals(last)) {
    throw new InvalidGeometryError(`${label} must be closed (first equals last coordinate)`);
  }
}

function isOnSegment(p: Coordinate, a: Coordinate, b: Coordinate): boolean {
  const cross =
    (p.latitude - a.latitude) * (b.longitude - a.longitude) -
    (p.longitude - a.longitude) * (b.latitude - a.latitude);
  if (cross !== 0) {
    return false;
  }
  return (
    p.longitude >= Math.min(a.longitude, b.longitude) &&
    p.longitude <= Math.max(a.longitude, b.longitude) &&
    p.latitude >= Math.min(a.latitude, b.latitude) &&
    p.latitude <= Math.max(a.latitude, b.latitude)
  );
}

type RingPosition = "inside" | "boundary" | "outside";

/** Even-odd ray casting with an explicit boundary check. Planar approximation in degrees. */
function locateInRing(point: Coordinate, ring: Ring): RingPosition {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i] as Coordinate;
    const b = ring[j] as Coordinate;
    if (isOnSegment(point, a, b)) {
      return "boundary";
    }
    const crosses =
      a.latitude > point.latitude !== b.latitude > point.latitude &&
      point.longitude <
        ((b.longitude - a.longitude) * (point.latitude - a.latitude)) / (b.latitude - a.latitude) +
          a.longitude;
    if (crosses) {
      inside = !inside;
    }
  }
  return inside ? "inside" : "outside";
}

/** Planar area of a ring in km2, using a local equirectangular projection (accurate at resort scale). */
function ringAreaSquareKm(ring: Ring): number {
  const meanLatRad = ((ring.reduce((sum, c) => sum + c.latitude, 0) / ring.length) * Math.PI) / 180;
  const project = (c: Coordinate): [number, number] => [
    EARTH_RADIUS_KM * ((c.longitude * Math.PI) / 180) * Math.cos(meanLatRad),
    EARTH_RADIUS_KM * ((c.latitude * Math.PI) / 180),
  ];
  let twiceArea = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = project(ring[i] as Coordinate);
    const [x2, y2] = project(ring[i + 1] as Coordinate);
    twiceArea += x1 * y2 - x2 * y1;
  }
  return Math.abs(twiceArea) / 2;
}

/** The smallest longitude/latitude box holding a shape. Planar: not for shapes crossing the antimeridian. */
export interface Bounds {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

/** The box covering every given box; null for none. */
export function boundsCovering(boxes: readonly Bounds[]): Bounds | null {
  if (boxes.length === 0) {
    return null;
  }
  return {
    west: Math.min(...boxes.map((b) => b.west)),
    south: Math.min(...boxes.map((b) => b.south)),
    east: Math.max(...boxes.map((b) => b.east)),
    north: Math.max(...boxes.map((b) => b.north)),
  };
}

/**
 * The skiable domain of a resort (marked pistes and operating lifts) as a WGS84 MultiPolygon.
 * A point on the outer boundary counts as inside. A point inside a hole counts as outside.
 * Planar approximation: valid for areas of resort size, not for polygons crossing the antimeridian.
 */
export class ResortArea {
  private constructor(private readonly polygons: readonly Polygon[]) {}

  static of(polygons: readonly Polygon[]): ResortArea {
    if (polygons.length === 0) {
      throw new InvalidGeometryError("A resort area needs at least one polygon");
    }
    polygons.forEach((polygon, index) => {
      validateRing(polygon.outer, `Polygon ${index} outer ring`);
      polygon.holes.forEach((hole, holeIndex) =>
        validateRing(hole, `Polygon ${index} hole ${holeIndex}`),
      );
    });
    return new ResortArea(
      Object.freeze(
        polygons.map((p) =>
          Object.freeze({
            outer: Object.freeze([...p.outer]),
            holes: Object.freeze(p.holes.map((h) => Object.freeze([...h]))),
          }),
        ),
      ),
    );
  }

  /** Read-only view of the polygons, for drawing. */
  polygonList(): readonly Polygon[] {
    return this.polygons;
  }

  /** The box holding every outer ring (holes lie inside their outer ring). */
  bounds(): Bounds {
    const points = this.polygons.flatMap((p) => p.outer);
    const longitudes = points.map((c) => c.longitude);
    const latitudes = points.map((c) => c.latitude);
    return {
      west: Math.min(...longitudes),
      south: Math.min(...latitudes),
      east: Math.max(...longitudes),
      north: Math.max(...latitudes),
    };
  }

  /** Approximate area in km2: outer rings minus holes. Assumes polygons do not overlap. */
  areaSquareKm(): number {
    return this.polygons.reduce(
      (total, polygon) =>
        total + ringAreaSquareKm(polygon.outer) - polygon.holes.reduce((h, ring) => h + ringAreaSquareKm(ring), 0),
      0,
    );
  }

  contains(point: Coordinate): boolean {
    return this.polygons.some((polygon) => {
      const inOuter = locateInRing(point, polygon.outer);
      if (inOuter === "outside") {
        return false;
      }
      if (inOuter === "boundary") {
        return true;
      }
      return polygon.holes.every((hole) => locateInRing(point, hole) !== "inside");
    });
  }
}
