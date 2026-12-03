import { CountryCode, ResortDirectory, boundsCovering } from "@snowstamp/domain";
import { BoundsDto, CountryEntryDto, CountryMapDto, ResortEntryDto, ResortShapeDto } from "../dto/Dtos.js";

const byName = (a: { readonly name: string }, b: { readonly name: string }): number =>
  a.name.localeCompare(b.name, "es", { sensitivity: "base" });

/** Queries for browsing the catalog: countries with resorts, and the resorts of one country. Read-only. */
export class CatalogService {
  constructor(private readonly directory: ResortDirectory) {}

  /** Countries that have at least one resort, sorted by name. */
  async listCountries(): Promise<readonly CountryEntryDto[]> {
    const listings = await this.directory.countries();
    return listings
      .filter((l) => l.resortCount > 0)
      .map((l) => CountryEntryDto.from(l))
      .sort(byName);
  }

  /** Resorts of a country, sorted by name. Fails fast on a malformed country code. */
  async listResorts(countryCode: string): Promise<readonly ResortEntryDto[]> {
    const listings = await this.directory.resortsIn(CountryCode.of(countryCode));
    return listings.map((l) => ResortEntryDto.from(l)).sort(byName);
  }

  /** The resorts of a country to draw on its map, sorted by name, with the box that frames them. */
  async countryMap(countryCode: string): Promise<CountryMapDto> {
    const resorts = await this.directory.resortMapOf(CountryCode.of(countryCode));
    const box = boundsCovering(resorts.map((r) => r.area.bounds()));
    return {
      bounds: box === null ? null : BoundsDto.from(box),
      resorts: resorts.map((r) => ResortShapeDto.from(r)).sort(byName),
    };
  }
}
