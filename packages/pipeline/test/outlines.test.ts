import { describe, expect, it } from "vitest";
import { countryOutlines, reduceRing, simplifyLine } from "../src/outlines.js";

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
      properties: { code: "ad" },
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

  it("fails fast on a geometry that is not a polygon", () => {
    expect(() =>
      countryOutlines([{ properties: { ISO_A2_EH: "ES" }, geometry: { type: "Point", coordinates: [0, 0] } }]),
    ).toThrow(/Point/);
  });
});
