import type { BoundsDto, CountryEntryDto, ResortShapeDto } from "@snowstamp/application";
import type { FeatureCollection, MultiPolygon, Point } from "geojson";

export interface ResortFeatureProperties {
  readonly key: string;
  readonly name: string;
  /** Whether the signed-in user has stamped it; always false when nobody is signed in. */
  readonly visited: boolean;
}

const NONE: ReadonlySet<string> = new Set();

/** Resort outlines, one feature per resort, identified by the resort key. */
export function resortShapes(
  resorts: readonly ResortShapeDto[],
  visited: ReadonlySet<string> = NONE,
): FeatureCollection<MultiPolygon, ResortFeatureProperties> {
  return {
    type: "FeatureCollection",
    features: resorts.map((r) => ({
      type: "Feature",
      id: r.key,
      properties: { key: r.key, name: r.name, visited: visited.has(r.key) },
      geometry: {
        type: "MultiPolygon",
        coordinates: r.polygons.map((polygon) => polygon.map((ring) => ring.map(([lon, lat]) => [lon, lat]))),
      },
    })),
  };
}

/** One point per resort at the centre of its box, so small resorts stay visible when zoomed out. */
export function resortPoints(
  resorts: readonly ResortShapeDto[],
  visited: ReadonlySet<string> = NONE,
): FeatureCollection<Point, ResortFeatureProperties> {
  return {
    type: "FeatureCollection",
    features: resorts.map((r) => ({
      type: "Feature",
      id: r.key,
      properties: { key: r.key, name: r.name, visited: visited.has(r.key) },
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

/** A bundled country outline: its code and the one point where its name is written. */
export interface CountryOutlineProperties {
  readonly code: string;
  readonly label: readonly [number, number];
}

/** Every country outline, keyed by code for tapping. No country is styled apart. */
export function worldCountries(
  outlines: FeatureCollection<MultiPolygon, CountryOutlineProperties>,
): FeatureCollection<MultiPolygon, { readonly code: string }> {
  return {
    type: "FeatureCollection",
    features: outlines.features.map((feature) => ({ ...feature, properties: { code: feature.properties.code } })),
  };
}

/** One name per country with resorts, in Spanish, at its label point (never repeated on islands or exclaves). */
export function countryLabels(
  outlines: FeatureCollection<MultiPolygon, CountryOutlineProperties>,
  countries: readonly CountryEntryDto[],
): FeatureCollection<Point, { readonly code: string; readonly name: string }> {
  const names = new Map(countries.map((c) => [c.code, c.name]));
  return {
    type: "FeatureCollection",
    features: outlines.features.flatMap((feature) => {
      const name = names.get(feature.properties.code);
      const [lon, lat] = feature.properties.label;
      return name === undefined
        ? []
        : [
            {
              type: "Feature" as const,
              id: feature.properties.code,
              properties: { code: feature.properties.code, name },
              geometry: { type: "Point" as const, coordinates: [lon, lat] },
            },
          ];
    }),
  };
}
