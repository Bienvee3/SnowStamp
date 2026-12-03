import { describe, expect, it } from "vitest";
import { InvalidCountryCodeError } from "@snowstamp/domain";
import { CatalogService } from "../../src/service/CatalogService.js";
import { FixedDirectory } from "../support/inMemory.js";

describe("CatalogService", () => {
  const service = new CatalogService(new FixedDirectory());

  it("lists only countries with resorts, sorted by name", async () => {
    const countries = await service.listCountries();

    expect(countries).toEqual([
      { code: "ad", name: "Andorra", continent: "europe", resortCount: 3 },
      { code: "at", name: "Austria", continent: "europe", resortCount: 3 },
      { code: "es", name: "España", continent: "europe", resortCount: 2 },
    ]);
  });

  it("lists a country's resorts sorted by name, accents ignored", async () => {
    const resorts = await service.listResorts("es");

    expect(resorts.map((r) => r.name)).toEqual(["Alto Campoo", "Astún", "Valdesquí"]);
    expect(resorts[0]).toEqual({ key: "es-alto-campoo", name: "Alto Campoo" });
  });

  it("returns no resorts for a country without any", async () => {
    expect(await service.listResorts("pt")).toEqual([]);
  });

  it("rejects a malformed country code", async () => {
    await expect(service.listResorts("spain")).rejects.toThrow(InvalidCountryCodeError);
  });

  it("draws a country's resorts sorted by name, framed by the box covering them all", async () => {
    const map = await service.countryMap("es");

    expect(map.bounds).toEqual([-3.9, 40.8, -0.5, 42.9]);
    expect(map.resorts.map((r) => r.key)).toEqual(["es-astun", "es-valdesqui"]);
    const astun = map.resorts[0];
    expect(astun?.bounds).toEqual([-0.6, 42.8, -0.5, 42.9]);
    expect(astun?.polygons[0]).toHaveLength(2);
    expect(astun?.polygons[0]?.[0]?.[0]).toEqual([-0.6, 42.8]);
  });

  it("returns an empty map without a frame for a country without resorts", async () => {
    expect(await service.countryMap("pt")).toEqual({ bounds: null, resorts: [] });
  });
});
