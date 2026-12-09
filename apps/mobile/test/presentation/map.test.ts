import { describe, expect, it } from "vitest";
import type { ResortShapeDto } from "@snowstamp/application";
import type { FeatureCollection, MultiPolygon } from "geojson";
import { centre, countryLabels, worldCountries, pressedValue, resortPoints, resortShapes } from "../../src/presentation/map";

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
    expect(shapes.features[0]?.properties).toEqual({ key: "es-astun", name: "Astún", visited: false });
    expect(shapes.features[0]?.geometry).toEqual({ type: "MultiPolygon", coordinates: astun.polygons });
  });
});

describe("visited resorts", () => {
  it("marks the stamped resorts on outlines and points", () => {
    const visited = new Set(["es-astun"]);
    expect(resortShapes([astun], visited).features[0]?.properties.visited).toBe(true);
    expect(resortPoints([astun], visited).features[0]?.properties.visited).toBe(true);
    expect(resortPoints([astun], new Set()).features[0]?.properties.visited).toBe(false);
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

describe("world map helpers", () => {
  const outline = (code: string, label: [number, number]) => ({
    type: "Feature" as const,
    id: code,
    properties: { code, label },
    geometry: { type: "MultiPolygon" as const, coordinates: astun.polygons.map((p) => p.map((r) => r.map(([x, y]) => [x, y]))) },
  });
  const outlines: FeatureCollection<MultiPolygon, { code: string; label: [number, number] }> = {
    type: "FeatureCollection",
    features: [outline("es", [-3.4, 40]), outline("pt", [-8, 39.6]), outline("ad", [1.5, 42.5])],
  };
  const countries = [
    { code: "es", name: "España", continent: "europe", resortCount: 32 },
    { code: "ad", name: "Andorra", continent: "europe", resortCount: 3 },
  ];

  it("keeps every country outline, keyed by its code only", () => {
    const result = worldCountries(outlines);

    expect(result.features.map((f) => f.properties)).toEqual([{ code: "es" }, { code: "pt" }, { code: "ad" }]);
    expect(result.features[0]?.geometry).toBe(outlines.features[0]?.geometry);
  });

  it("writes each country with resorts once, in Spanish, at its label point", () => {
    const labels = countryLabels(outlines, countries);

    expect(labels.features).toEqual([
      { type: "Feature", id: "es", properties: { code: "es", name: "España" }, geometry: { type: "Point", coordinates: [-3.4, 40] } },
      { type: "Feature", id: "ad", properties: { code: "ad", name: "Andorra" }, geometry: { type: "Point", coordinates: [1.5, 42.5] } },
    ]);
  });
});
