import { describe, expect, it } from "vitest";
import type { ResortShapeDto } from "@snowstamp/application";
import { centre, pressedResortKey, resortPoints, resortShapes } from "../../src/presentation/map";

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

describe("pressedResortKey", () => {
  it("returns the key of the first pressed resort feature", () => {
    expect(pressedResortKey([{ properties: {} }, { properties: { key: "es-astun" } }])).toBe("es-astun");
  });

  it("returns null when no feature carries a resort key", () => {
    expect(pressedResortKey([])).toBeNull();
    expect(pressedResortKey([{ properties: null }, { properties: { key: 3 } }])).toBeNull();
  });
});
