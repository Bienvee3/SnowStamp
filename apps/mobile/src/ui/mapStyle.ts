import type { StyleSpecification } from "@maplibre/maplibre-react-native";
import { colors } from "./theme";

/** Fonts for map labels, served by OpenFreeMap. */
const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

/**
 * Plain blue-and-white map used everywhere: only a sea colour, no streets or towns. Countries (`CountryLand`) and
 * resorts are drawn on top from SnowStamp's own data.
 */
export const PLAIN_MAP_STYLE: StyleSpecification = {
  version: 8,
  glyphs: GLYPHS_URL,
  sources: {},
  layers: [{ id: "sea", type: "background", paint: { "background-color": colors.sea } }],
};

export const LABEL_FONT = ["Noto Sans Regular"];
