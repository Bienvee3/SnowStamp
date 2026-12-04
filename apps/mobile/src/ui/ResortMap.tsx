import { useEffect, useMemo, useRef } from "react";
import { StyleSheet } from "react-native";
import { Camera, type CameraRef, GeoJSONSource, Layer, Map, type FilterSpecification } from "@maplibre/maplibre-react-native";
import type { CountryMapDto } from "@snowstamp/application";
import { pressedValue, resortPoints, resortShapes } from "../presentation/map";
import { CountryLand } from "./CountryLand";
import { PLAIN_MAP_STYLE } from "./mapStyle";
import { colors } from "./theme";

const FRAME_PADDING = { top: 32, right: 32, bottom: 32, left: 32 };
const FLY_DURATION_MS = 600;
/** Below this zoom a resort is drawn as a dot; from it on, as its outline. */
const OUTLINE_MIN_ZOOM = 9;

interface Props {
  readonly map: CountryMapDto;
  readonly selectedKey: string | null;
  readonly onSelect: (key: string) => void;
}

export function ResortMap({ map, selectedKey, onSelect }: Props) {
  const camera = useRef<CameraRef>(null);
  const shapes = useMemo(() => resortShapes(map.resorts), [map]);
  const points = useMemo(() => resortPoints(map.resorts), [map]);
  const isSelected: FilterSpecification = ["==", ["get", "key"], selectedKey ?? ""];

  useEffect(() => {
    const resort = map.resorts.find((r) => r.key === selectedKey);
    if (resort !== undefined) {
      camera.current?.fitBounds([...resort.bounds], { padding: FRAME_PADDING, duration: FLY_DURATION_MS });
    }
  }, [map, selectedKey]);

  return (
    <Map
      style={styles.map}
      mapStyle={PLAIN_MAP_STYLE}
      logo={false}
      compass={false}
      attribution={false}
    >
      <Camera
        ref={camera}
        initialViewState={map.bounds === null ? { center: [0, 30], zoom: 1 } : { bounds: [...map.bounds], padding: FRAME_PADDING }}
      />
      <CountryLand />
      <GeoJSONSource
        id="resort-shapes"
        data={shapes}
        onPress={(e) => {
          const key = pressedValue(e.nativeEvent.features, "key");
          if (key !== null) onSelect(key);
        }}
      >
        <Layer
          id="resort-fill"
          type="fill"
          minzoom={OUTLINE_MIN_ZOOM}
          paint={{
            "fill-color": ["case", isSelected, colors.navy, colors.blue],
            "fill-opacity": 0.35,
          }}
        />
        <Layer
          id="resort-outline"
          type="line"
          minzoom={OUTLINE_MIN_ZOOM}
          paint={{ "line-color": colors.navy, "line-width": ["case", isSelected, 3, 1.5] }}
        />
      </GeoJSONSource>
      <GeoJSONSource
        id="resort-points"
        data={points}
        onPress={(e) => {
          const key = pressedValue(e.nativeEvent.features, "key");
          if (key !== null) onSelect(key);
        }}
      >
        <Layer
          id="resort-dot"
          type="circle"
          maxzoom={OUTLINE_MIN_ZOOM}
          paint={{
            "circle-color": ["case", isSelected, colors.navy, colors.blue],
            "circle-radius": ["case", isSelected, 8, 5],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5,
          }}
        />
      </GeoJSONSource>
    </Map>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
