import type { BoundsDto, ResortShapeDto } from "@snowstamp/application";
import type { FeatureCollection, MultiPolygon, Point } from "geojson";

export interface ResortFeatureProperties {
  readonly key: string;
  readonly name: string;
}

/** Resort outlines, one feature per resort, identified by the resort key. */
export function resortShapes(resorts: readonly ResortShapeDto[]): FeatureCollection<MultiPolygon, ResortFeatureProperties> {
  return {
    type: "FeatureCollection",
    features: resorts.map((r) => ({
      type: "Feature",
      id: r.key,
      properties: { key: r.key, name: r.name },
      geometry: {
        type: "MultiPolygon",
        coordinates: r.polygons.map((polygon) => polygon.map((ring) => ring.map(([lon, lat]) => [lon, lat]))),
      },
    })),
  };
}

/** One point per resort at the centre of its box, so small resorts stay visible when zoomed out. */
export function resortPoints(resorts: readonly ResortShapeDto[]): FeatureCollection<Point, ResortFeatureProperties> {
  return {
    type: "FeatureCollection",
    features: resorts.map((r) => ({
      type: "Feature",
      id: r.key,
      properties: { key: r.key, name: r.name },
      geometry: { type: "Point", coordinates: centre(r.bounds) },
    })),
  };
}

/** The middle of a [west, south, east, north] box. */
export function centre([west, south, east, north]: BoundsDto): [number, number] {
  return [(west + east) / 2, (south + north) / 2];
}

/** The resort key carried by a pressed map feature, if any. */
export function pressedResortKey(features: readonly { readonly properties?: unknown }[]): string | null {
  for (const feature of features) {
    const key = (feature.properties as { key?: unknown } | null | undefined)?.key;
    if (typeof key === "string") {
      return key;
    }
  }
  return null;
}
