import type { PostgrestClient } from "@supabase/postgrest-js";
import {
  Continent,
  Country,
  CountryCode,
  CountryListing,
  ProviderFailureError,
  Resort,
  ResortDirectory,
  ResortKey,
  ResortListing,
} from "@snowstamp/domain";
import { fetchAll } from "./fetchAll.js";
import { GeoJsonGeometry, toArea } from "./geojson.js";

interface DirectoryRow {
  readonly code: string;
  readonly name: string;
  readonly continent: string;
  readonly resort_count: number;
}

interface ResortRow {
  readonly key: string;
  readonly name: string;
}

interface ResortShapeRow {
  readonly key: string;
  readonly name: string;
  readonly area: GeoJsonGeometry;
}

const CONTINENTS = new Set<string>(Object.values(Continent));

/** Supabase adapter for browsing the catalog without geometry. */
export class SupabaseResortDirectory implements ResortDirectory {
  constructor(private readonly client: PostgrestClient) {}

  async countries(): Promise<readonly CountryListing[]> {
    const rows = await fetchAll<DirectoryRow>(
      (from, to) => this.client.rpc("country_directory").range(from, to),
      "countries",
    );
    return rows.map((row) => {
      if (!CONTINENTS.has(row.continent)) {
        throw new ProviderFailureError(`Unknown continent "${row.continent}" for ${row.code}`);
      }
      return {
        country: Country.of(CountryCode.of(row.code), row.continent as Continent),
        name: row.name,
        resortCount: Number(row.resort_count),
      };
    });
  }

  async resortsIn(country: CountryCode): Promise<readonly ResortListing[]> {
    const rows = await fetchAll<ResortRow>(
      (from, to) =>
        this.client.from("resorts").select("key, name").eq("country_code", country.value).order("key").range(from, to),
      "resorts",
    );
    return rows.map((row) => ({ key: ResortKey.of(row.key), name: row.name }));
  }

  async resortMapOf(country: CountryCode): Promise<readonly Resort[]> {
    const rows = await fetchAll<ResortShapeRow>(
      (from, to) => this.client.rpc("country_resort_map", { country: country.value }).range(from, to),
      "resort map",
    );
    return rows.map((row) => Resort.create(ResortKey.of(row.key), row.name, toArea(row.area)));
  }
}
