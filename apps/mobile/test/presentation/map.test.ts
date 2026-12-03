import { describe, expect, it } from "vitest";
import type { ResortShapeDto } from "@snowstamp/application";
import type { FeatureCollection, MultiPolygon } from "geojson";
import { centre, countriesWithResorts, pressedValue, resortPoints, resortShapes } from "../../src/presentation/map";

const astun: ResortShapeDto = {
  key: "es-astun",
  name: "Astún",
  bounds: [-0.6, 42.8, -0.5, 42.9],
  polygons: [
    [
      [
        [-0.6, 42.8],
        [-0.5, 42.8],
        [-0.5, 42.9],
        [-0.6, 42.8],
      ],
    ],
  ],
};

describe("resortShapes", () => {
  it("turns each resort into a MultiPolygon feature keyed by the resort", () => {
    const shapes = resortShapes([astun]);

    expect(shapes.features).toHaveLength(1);
    expect(shapes.features[0]?.id).toBe("es-astun");
    expect(shapes.features[0]?.properties).toEqual({ key: "es-astun", name: "Astún" });
    expect(shapes.features[0]?.geometry).toEqual({ type: "MultiPolygon", coordinates: astun.polygons });
  });
});

describe("resortPoints", () => {
  it("places one point per resort at the centre of its box", () => {
    const points = resortPoints([astun]);

    const [lon, lat] = points.features[0]?.geometry.coordinates ?? [];
    expect(lon).toBeCloseTo(-0.55);
    expect(lat).toBeCloseTo(42.85);
  });
});

describe("centre", () => {
  it("is the middle of the box", () => {
    expect(centre([0, 10, 2, 20])).toEqual([1, 15]);
  });
});

describe("pressedValue", () => {
  it("returns the property of the first pressed feature that carries it", () => {
    expect(pressedValue([{ properties: {} }, { properties: { key: "es-astun" } }], "key")).toBe("es-astun");
  });

  it("returns null when no feature carries the property as text", () => {
    expect(pressedValue([], "key")).toBeNull();
    expect(pressedValue([{ properties: null }, { properties: { key: 3 } }], "key")).toBeNull();
  });
});

describe("countriesWithResorts", () => {
  const outline = (code: string) => ({
    type: "Feature" as const,
    id: code,
    properties: { code },
    geometry: { type: "MultiPolygon" as const, coordinates: astun.polygons.map((p) => p.map((r) => r.map(([x, y]) => [x, y]))) },
  });
  const outlines: FeatureCollection<MultiPolygon, { code: string }> = {
    type: "FeatureCollection",
    features: [outline("es"), outline("pt"), outline("ad")],
  };

  it("keeps only countries with resorts and adds their name and resort count", () => {
    const result = countriesWithResorts(outlines, [
      { code: "es", name: "España", continent: "europe", resortCount: 32 },
      { code: "ad", name: "Andorra", continent: "europe", resortCount: 3 },
    ]);

    expect(result.features.map((f) => f.properties)).toEqual([
      { code: "es", name: "España", resortCount: 32 },
      { code: "ad", name: "Andorra", resortCount: 3 },
    ]);
    expect(result.features[0]?.geometry).toBe(outlines.features[0]?.geometry);
  });
});
