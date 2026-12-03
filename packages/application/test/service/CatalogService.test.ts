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
});
