import type { CountryEntryDto } from "@snowstamp/application";

/** Spanish continent names, in the order the countries screen shows them (most resorts first). */
const CONTINENTS: ReadonlyArray<readonly [string, string]> = [
  ["europe", "Europa"],
  ["north-america", "América del Norte"],
  ["asia", "Asia"],
  ["south-america", "América del Sur"],
  ["oceania", "Oceanía"],
  ["africa", "África"],
  ["antarctica", "Antártida"],
];

export interface ContinentSection {
  readonly title: string;
  readonly data: readonly CountryEntryDto[];
}

/** Lowercase, without accents, for searching "Japon" and finding "Japón". */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Items whose name contains the query, ignoring case and accents; all items for an empty query. */
export function filterByName<T extends { readonly name: string }>(items: readonly T[], query: string): readonly T[] {
  const needle = normalize(query);
  return needle === "" ? items : items.filter((item) => normalize(item.name).includes(needle));
}

/** Countries grouped by continent in a fixed order, keeping each group's order; empty groups are left out. */
export function groupByContinent(countries: readonly CountryEntryDto[]): readonly ContinentSection[] {
  return CONTINENTS.map(([code, title]) => ({ title, data: countries.filter((c) => c.continent === code) })).filter(
    (section) => section.data.length > 0,
  );
}

/** "1 estación", "12 estaciones". */
export function resortCountLabel(count: number): string {
  return count === 1 ? "1 estación" : `${count.toLocaleString("es-ES")} estaciones`;
}
