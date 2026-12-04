import type { StyleSpecification } from "@maplibre/maplibre-react-native";
import { colors } from "./theme";

/** Light OpenStreetMap vector style (OpenFreeMap "positron", no key), for a country's resorts. Attribution shows in the map's info button. */
export const COUNTRY_MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/** Fonts for map labels, served by OpenFreeMap. */
const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

/** Plain blue-and-white world: only a sea colour; the countries are drawn on top from the bundled outlines. */
export const WORLD_MAP_STYLE: StyleSpecification = {
  version: 8,
  glyphs: GLYPHS_URL,
  sources: {},
  layers: [{ id: "sea", type: "background", paint: { "background-color": colors.sea } }],
};

export const LABEL_FONT = ["Noto Sans Regular"];
