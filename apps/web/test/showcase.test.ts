import { describe, expect, it } from "vitest";
import type { ViewBox } from "../lib/showcase";
import { project } from "../lib/projection";
import {
  STAMPS,
  STOPS,
  CATALOG_COUNTRIES,
  CATALOG_RESORTS,
  FRIEND,
  YOU,
  formatPercentage,
  progressAt,
  activeStop,
  cameraAt,
  fitViewBox,
  stampProgress,
  tally,
} from "../lib/showcase";

const ASPECT = 16 / 9;

function expectSameView(actual: ViewBox, expected: ViewBox): void {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
  expect(actual.w).toBeCloseTo(expected.w, 6);
  expect(actual.h).toBeCloseTo(expected.h, 6);
}

describe("project", () => {
  it("puts the antimeridian west edge at x=0 and the northern crop at y=0", () => {
    expect(project(-180, 84)).toEqual([0, 0]);
  });

  it("grows eastwards and southwards", () => {
    const [x, y] = project(0, 0);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
  });
});

describe("fitViewBox", () => {
  it("keeps the requested aspect ratio", () => {
    const view = fitViewBox(STOPS[2]!.box, ASPECT);
    expect(view.w / view.h).toBeCloseTo(ASPECT);
  });

  it("still contains the box on a portrait phone", () => {
    const stop = STOPS[2]!;
    const view = fitViewBox(stop.box, 9 / 19);
    const [x0, y0] = project(stop.box.lonMin, stop.box.latMax);
    const [x1, y1] = project(stop.box.lonMax, stop.box.latMin);
    expect(view.x).toBeLessThanOrEqual(x0);
    expect(view.x + view.w).toBeGreaterThanOrEqual(x1);
    expect(view.y).toBeLessThanOrEqual(y0);
    expect(view.y + view.h).toBeGreaterThanOrEqual(y1);
  });
});

describe("cameraAt", () => {
  it("starts on the whole world and ends on it", () => {
    expectSameView(cameraAt(0, ASPECT), cameraAt(1, ASPECT));
    expect(cameraAt(0, ASPECT).w).toBeGreaterThan(cameraAt(STOPS[2]!.at, ASPECT).w);
  });

  it("holds still on a stop while its stamps land", () => {
    const stop = STOPS[1]!;
    expectSameView(cameraAt(stop.at, ASPECT), fitViewBox(stop.box, ASPECT));
    expectSameView(cameraAt(stop.at + 0.04, ASPECT), fitViewBox(stop.box, ASPECT));
  });

  it("arrives at each stop's own view", () => {
    for (const stop of STOPS.slice(1)) {
      expectSameView(cameraAt(stop.at, ASPECT), fitViewBox(stop.box, ASPECT));
    }
  });

  it("clamps progress outside 0-1", () => {
    expectSameView(cameraAt(-3, ASPECT), cameraAt(0, ASPECT));
    expectSameView(cameraAt(7, ASPECT), cameraAt(1, ASPECT));
  });

  it("travels monotonically in zoom between two stops", () => {
    const a = STOPS[1]!;
    const b = STOPS[2]!;
    const widths = [0, 0.25, 0.5, 0.75, 1].map((t) => cameraAt(a.at + 0.07 + t * (b.at - 0.01 - a.at - 0.07), ASPECT).w);
    const expected = fitViewBox(a.box, ASPECT).w > fitViewBox(b.box, ASPECT).w;
    for (let i = 1; i < widths.length; i += 1) {
      expect(widths[i]! <= widths[i - 1]!).toBe(expected);
    }
  });
});

describe("stamps", () => {
  it("lands a stamp only after its time, fully after its span", () => {
    const stamp = STAMPS[0]!;
    expect(stampProgress(stamp.at - 0.001, stamp)).toBe(0);
    expect(stampProgress(stamp.at + 0.5, stamp)).toBe(1);
    expect(stampProgress(stamp.at + 0.015, stamp)).toBeGreaterThan(0);
  });

  it("lands every stamp before the film ends so the final tally is complete", () => {
    for (const stamp of STAMPS) {
      expect(stamp.at).toBeLessThan(0.9);
    }
    expect(tally(1).stamps).toBe(STAMPS.length);
    expect(tally(1).countries.size).toBe(new Set(STAMPS.map((s) => s.country)).size);
  });

  it("counts nothing at the start and grows with scroll", () => {
    expect(tally(0).stamps).toBe(0);
    expect(tally(0.4).stamps).toBeGreaterThan(tally(0.2).stamps);
  });

  it("puts every resort inside the box of the stop that shows it, except the closing world view", () => {
    for (const stop of STOPS.filter((s) => s.id !== "mundo")) {
      for (const r of stop.resorts) {
        expect(r.lon).toBeGreaterThanOrEqual(stop.box.lonMin);
        expect(r.lon).toBeLessThanOrEqual(stop.box.lonMax);
        expect(r.lat).toBeGreaterThanOrEqual(stop.box.latMin);
        expect(r.lat).toBeLessThanOrEqual(stop.box.latMax);
      }
    }
  });
});

describe("activeStop", () => {
  it("follows the camera's stops", () => {
    expect(activeStop(0)).toBe(0);
    expect(activeStop(STOPS[2]!.at)).toBe(2);
    expect(activeStop(1)).toBe(STOPS.length - 1);
  });

  it("brings the caption in before the camera arrives", () => {
    expect(activeStop(STOPS[1]!.at - 0.04)).toBe(1);
  });
});

describe("percentages", () => {
  it("measures the example passport against the real catalog", () => {
    const [spain, andorra] = progressAt(STOPS[1]!);
    expect(spain).toMatchObject({ name: "España", visited: 2 });
    expect(spain!.percentage).toBeCloseTo((2 / spain!.total) * 100);
    expect(andorra).toMatchObject({ name: "Andorra", visited: 1 });
  });

  it("never shows more visited resorts than a country has", () => {
    for (const country of STOPS.flatMap(progressAt)) {
      expect(country.visited).toBeLessThanOrEqual(country.total);
    }
    expect(STAMPS.length).toBeLessThan(CATALOG_RESORTS);
    expect(CATALOG_COUNTRIES).toBeGreaterThan(0);
  });

  it("refuses a country that is not in the catalog", () => {
    const stop = { ...STOPS[1]!, resorts: [{ name: "X", country: "XX", lat: 0, lon: 0 }] };
    expect(() => progressAt(stop)).toThrow("XX");
  });

  it("writes percentages the Spanish way", () => {
    expect(formatPercentage(6.4516)).toBe("6,5\u00a0%");
    expect(formatPercentage(50)).toBe("50\u00a0%");
  });

  it("gives each rival the percentage its lit resorts add up to", () => {
    for (const side of [YOU, FRIEND]) {
      const lit = side.points.filter((p) => p.visited).length;
      expect(side.percentage).toBeCloseTo((lit / side.points.length) * 100);
    }
    expect(YOU.percentage).toBeGreaterThan(FRIEND.percentage);
  });
});
