import { CountryCode, ResortDirectory } from "@snowstamp/domain";
import { CountryEntryDto, ResortEntryDto } from "../dto/Dtos.js";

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
}
