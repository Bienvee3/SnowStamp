import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { Camera, GeoJSONSource, Layer, Map } from "@maplibre/maplibre-react-native";
import type { CountryEntryDto } from "@snowstamp/application";
import { countryLabels } from "../presentation/map";
import { CountryLand, OUTLINES } from "./CountryLand";
import { LABEL_FONT, PLAIN_MAP_STYLE } from "./mapStyle";
import { colors } from "./theme";

/** Opening view: Europe and the Americas' ski regions in sight, the whole world one pinch away. */
const START_CENTER: [number, number] = [10, 35];
const START_ZOOM = 1.3;
/** No zooming out past one world width, so the world is never drawn twice side by side. */
const MIN_ZOOM = 1;

interface Props {
  readonly countries: readonly CountryEntryDto[];
  readonly onSelect: (code: string) => void;
}

/** Plain blue-and-white world map; tapping a country reports its code. */
export function WorldMap({ countries, onSelect }: Props) {
  const labels = useMemo(() => countryLabels(OUTLINES, countries), [countries]);

  return (
    <Map style={styles.map} mapStyle={PLAIN_MAP_STYLE} logo={false} compass={false} attribution={false}>
      <Camera minZoom={MIN_ZOOM} initialViewState={{ center: START_CENTER, zoom: START_ZOOM }} />
      <CountryLand onPress={onSelect} />
      <GeoJSONSource id="country-labels" data={labels}>
        <Layer
          id="country-name"
          type="symbol"
          minzoom={2}
          layout={{ "text-field": ["get", "name"], "text-font": LABEL_FONT, "text-size": 12, "text-max-width": 8 }}
          paint={{ "text-color": colors.navy, "text-halo-color": colors.background, "text-halo-width": 1 }}
        />
      </GeoJSONSource>
    </Map>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
