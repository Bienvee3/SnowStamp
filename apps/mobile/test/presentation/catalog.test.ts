import { describe, expect, it } from "vitest";
import type { CountryEntryDto } from "@snowstamp/application";
import { filterByName, groupByContinent, normalize, resortCountLabel } from "../../src/presentation/catalog";

const country = (code: string, name: string, continent: string, resortCount = 1): CountryEntryDto => ({
  code,
  name,
  continent,
  resortCount,
});

describe("normalize", () => {
  it("drops case, accents and surrounding spaces", () => {
    expect(normalize("  Japón ")).toBe("japon");
  });
});

describe("filterByName", () => {
  const items = [{ name: "Japón" }, { name: "Andorra" }, { name: "España" }];

  it("matches ignoring case and accents", () => {
    expect(filterByName(items, "JAPON")).toEqual([{ name: "Japón" }]);
    expect(filterByName(items, "espa")).toEqual([{ name: "España" }]);
  });

  it("returns every item for a blank query", () => {
    expect(filterByName(items, "  ")).toBe(items);
  });

  it("returns nothing when no name matches", () => {
    expect(filterByName(items, "Chile")).toEqual([]);
  });
});

describe("groupByContinent", () => {
  it("orders continents by the fixed list, keeps country order and drops empty continents", () => {
    const countries = [
      country("jp", "Japón", "asia"),
      country("ad", "Andorra", "europe"),
      country("es", "España", "europe"),
      country("cl", "Chile", "south-america"),
    ];

    const sections = groupByContinent(countries);

    expect(sections.map((s) => s.title)).toEqual(["Europa", "Asia", "América del Sur"]);
    expect(sections[0]?.data.map((c) => c.code)).toEqual(["ad", "es"]);
  });

  it("returns no sections for no countries", () => {
    expect(groupByContinent([])).toEqual([]);
  });
});

describe("resortCountLabel", () => {
  it("uses the singular for one resort", () => {
    expect(resortCountLabel(1)).toBe("1 estación");
  });

  it("uses the plural otherwise", () => {
    expect(resortCountLabel(0)).toBe("0 estaciones");
    expect(resortCountLabel(37)).toBe("37 estaciones");
  });
});
