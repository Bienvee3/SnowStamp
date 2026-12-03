// Usage: npm run outlines -w @snowstamp/pipeline
// Downloads Natural Earth 1:50m countries and writes the versioned apps/mobile/assets/countries.json for the world map.
import { writeFile } from "node:fs/promises";
import { ProviderFailureError } from "@snowstamp/domain";
import { NATURAL_EARTH_URL, countryOutlines } from "./outlines.js";

const response = await fetch(NATURAL_EARTH_URL);
if (!response.ok) {
  throw new ProviderFailureError(`Natural Earth answered ${response.status}`);
}
const source = (await response.json()) as { features: Parameters<typeof countryOutlines>[0] };
const outlines = countryOutlines(source.features);
const json = JSON.stringify(outlines);
await writeFile(new URL("../../../apps/mobile/assets/countries.json", import.meta.url), json);
console.log(`${outlines.features.length} countries, ${(json.length / 1024).toFixed(0)} KB`);
