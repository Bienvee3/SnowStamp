import { describe, expect, it } from "vitest";
import { countryOutlines, labelPoint, reduceRing, ringArea, simplifyLine } from "../src/outlines.js";

const square: [number, number][] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0, 0],
];

describe("simplifyLine", () => {
  it("drops points closer to the line than the tolerance and keeps the ends", () => {
    const line: [number, number][] = [
      [0, 0],
      [1, 0.001],
      [2, 0],
      [3, 2],
    ];
    expect(simplifyLine(line, 0.01)).toEqual([
      [0, 0],
      [2, 0],
      [3, 2],
    ]);
  });

  it("returns lines of two points or fewer unchanged", () => {
    expect(simplifyLine([[0, 0]], 1)).toEqual([[0, 0]]);
  });
});

describe("reduceRing", () => {
  it("rounds coordinates and keeps the ring closed", () => {
    const ring: [number, number][] = [
      [0.004, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0.004, 0],
    ];
    expect(reduceRing(ring, 0, 2)).toEqual(square);
  });

  it("closes a ring that rounding left open", () => {
    const ring: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0.004, 0.006],
    ];
    const reduced = reduceRing(ring, 0, 2);
    expect(reduced?.[0]).toEqual(reduced?.[reduced.length - 1]);
  });

  it("drops a ring that collapses below four points", () => {
    const tiny: [number, number][] = [
      [0, 0],
      [0.001, 0],
      [0.001, 0.001],
      [0, 0],
    ];
    expect(reduceRing(tiny, 0, 2)).toBeNull();
  });
});

describe("countryOutlines", () => {
  it("keeps countries with an ISO code as lowercase MultiPolygons sorted by code, with attribution", () => {
    const outlines = countryOutlines(
      [
        { properties: { ISO_A2_EH: "FR" }, geometry: { type: "MultiPolygon", coordinates: [[square]] } },
        { properties: { ISO_A2_EH: "AD" }, geometry: { type: "Polygon", coordinates: [square] } },
        { properties: { ISO_A2_EH: "-99" }, geometry: { type: "Polygon", coordinates: [square] } },
        { properties: {}, geometry: null },
      ],
      0,
      2,
    );

    expect(outlines.attribution).toMatch(/Natural Earth/);
    expect(outlines.features.map((f) => f.id)).toEqual(["ad", "fr"]);
    expect(outlines.features[0]).toEqual({
      type: "Feature",
      id: "ad",
      properties: { code: "ad", label: [0.5, 0.5] },
      geometry: { type: "MultiPolygon", coordinates: [[square]] },
    });
  });

  it("leaves out a country whose every polygon collapses", () => {
    const speck: [number, number][] = [
      [0, 0],
      [0.001, 0],
      [0.001, 0.001],
      [0, 0],
    ];
    const outlines = countryOutlines(
      [{ properties: { ISO_A2_EH: "MC" }, geometry: { type: "Polygon", coordinates: [speck] } }],
      0,
      2,
    );
    expect(outlines.features).toEqual([]);
  });

  it("drops holes that collapse but keeps the country", () => {
    const speck: [number, number][] = [
      [0.5, 0.5],
      [0.501, 0.5],
      [0.501, 0.501],
      [0.5, 0.5],
    ];
    const outlines = countryOutlines(
      [{ properties: { ISO_A2_EH: "IT" }, geometry: { type: "Polygon", coordinates: [square, speck] } }],
      0,
      2,
    );
    expect(outlines.features[0]?.geometry.coordinates).toEqual([[square]]);
  });

  it("merges a country split into several features into one outline with one label", () => {
    const territory: [number, number][] = [
      [50, 50],
      [51, 50],
      [51, 51],
      [50, 51],
      [50, 50],
    ];
    const big: [number, number][] = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ];
    const outlines = countryOutlines(
      [
        { properties: { ISO_A2_EH: "AU" }, geometry: { type: "Polygon", coordinates: [big] } },
        { properties: { ISO_A2_EH: "AU" }, geometry: { type: "Polygon", coordinates: [territory] } },
      ],
      0,
      2,
    );

    expect(outlines.features).toHaveLength(1);
    expect(outlines.features[0]?.geometry.coordinates).toEqual([[big], [territory]]);
    expect(outlines.features[0]?.properties.label).toEqual([5, 5]);
  });

  it("fails fast on a geometry that is not a polygon", () => {
    expect(() =>
      countryOutlines([{ properties: { ISO_A2_EH: "ES" }, geometry: { type: "Point", coordinates: [0, 0] } }]),
    ).toThrow(/Point/);
  });
});

describe("ringArea", () => {
  it("measures a ring in square degrees whatever its winding", () => {
    expect(ringArea(square)).toBe(1);
    expect(ringArea([...square].reverse())).toBe(1);
  });
});

describe("labelPoint", () => {
  const rect = (w: number, s: number, e: number, n: number): [number, number][] => [
    [w, s],
    [e, s],
    [e, n],
    [w, n],
    [w, s],
  ];

  it("places the label in the middle of the largest part, not on an island", () => {
    const mainland = rect(0, 0, 10, 10);
    const island = rect(20, 20, 21, 21);
    expect(labelPoint([[island], [mainland]])).toEqual([5, 5]);
  });

  it("keeps the label inside an L-shaped country, away from the notch", () => {
    const lShape: [number, number][] = [
      [0, 0],
      [10, 0],
      [10, 2],
      [2, 2],
      [2, 10],
      [0, 10],
      [0, 0],
    ];
    const [x, y] = labelPoint([[lShape]]);
    expect(x <= 2 || y <= 2).toBe(true);
  });

  it("keeps the label out of a hole", () => {
    const [x, y] = labelPoint([[rect(0, 0, 10, 10), rect(3, 3, 7, 7)]]);
    expect(x > 3 && x < 7 && y > 3 && y < 7).toBe(false);
  });

  it("falls back to the first vertex for a shape with no inside grid point", () => {
    const sliver: [number, number][] = [
      [0, 0],
      [1, 0],
      [0, 0],
      [0, 0],
    ];
    expect(labelPoint([[sliver]])).toEqual([0, 0]);
    expect(labelPoint([])).toEqual([0, 0]);
  });
});
