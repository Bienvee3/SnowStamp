import type { PostgrestClient } from "@supabase/postgrest-js";
import {
  Continent,
  Country,
  CountryCode,
  ProviderFailureError,
  Resort,
  ResortCatalog,
  ResortKey,
} from "@snowstamp/domain";
import { fetchAll } from "./fetchAll.js";
import { GeoJsonGeometry, toArea } from "./geojson.js";

interface CatalogRow {
  readonly key: string;
  readonly name: string;
  readonly country_code: string;
  readonly area: GeoJsonGeometry;
}

interface CountryRow {
  readonly code: string;
  readonly continent: string;
}

const CONTINENTS = new Set<string>(Object.values(Continent));

/** Supabase adapter for the read-only resort and country catalog. */
export class SupabaseResortCatalog implements ResortCatalog {
  constructor(private readonly client: PostgrestClient) {}

  async resorts(): Promise<readonly Resort[]> {
    const rows = await fetchAll<CatalogRow>((from, to) => this.client.rpc("resort_catalog").range(from, to), "resorts");
    return rows.map((row) => Resort.create(ResortKey.of(row.key), row.name, toArea(row.area)));
  }

  async countries(): Promise<readonly Country[]> {
    const rows = await fetchAll<CountryRow>(
      (from, to) => this.client.from("countries").select("code, continent").order("code").range(from, to),
      "countries",
    );
    return rows.map((row) => {
      if (!CONTINENTS.has(row.continent)) {
        throw new ProviderFailureError(`Unknown continent "${row.continent}" for ${row.code}`);
      }
      return Country.of(CountryCode.of(row.code), row.continent as Continent);
    });
  }

  async contains(key: ResortKey): Promise<boolean> {
    const { data, error } = await this.client.from("resorts").select("key").eq("key", key.value).limit(1);
    if (error !== null) {
      throw new ProviderFailureError(`Could not look up resort ${key.value}: ${error.message}`);
    }
    return (data ?? []).length > 0;
  }
}
