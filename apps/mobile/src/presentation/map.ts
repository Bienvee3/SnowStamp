import type { BoundsDto, CountryEntryDto, ResortShapeDto } from "@snowstamp/application";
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

/** The string value of a property on the first pressed map feature that carries one, if any. */
export function pressedValue(features: readonly { readonly properties?: unknown }[], property: string): string | null {
  for (const feature of features) {
    const value = (feature.properties as Record<string, unknown> | null | undefined)?.[property];
    if (typeof value === "string") {
      return value;
    }
  }
  return null;
}

export interface CountryFeatureProperties {
  readonly code: string;
  /** Spanish name, only for countries with resorts (the ones worth labelling and opening). */
  readonly name?: string;
}

/** Every country outline; those with resorts also carry their Spanish name. No country is styled apart. */
export function worldCountries(
  outlines: FeatureCollection<MultiPolygon, { readonly code: string }>,
  countries: readonly CountryEntryDto[],
): FeatureCollection<MultiPolygon, CountryFeatureProperties> {
  const names = new Map(countries.map((c) => [c.code, c.name]));
  return {
    type: "FeatureCollection",
    features: outlines.features.map((feature) => {
      const name = names.get(feature.properties.code);
      return { ...feature, properties: name === undefined ? { code: feature.properties.code } : { code: feature.properties.code, name } };
    }),
  };
}
