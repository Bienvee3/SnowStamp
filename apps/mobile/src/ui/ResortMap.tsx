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
  /** Keys of the resorts the signed-in user has stamped; drawn as filled "stamps". */
  readonly visited: ReadonlySet<string>;
  readonly onSelect: (key: string) => void;
}

export function ResortMap({ map, selectedKey, visited, onSelect }: Props) {
  const camera = useRef<CameraRef>(null);
  const shapes = useMemo(() => resortShapes(map.resorts, visited), [map, visited]);
  const points = useMemo(() => resortPoints(map.resorts, visited), [map, visited]);
  const isVisited: FilterSpecification = ["==", ["get", "visited"], true];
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
            "fill-color": ["case", isVisited, colors.navy, colors.blue],
            "fill-opacity": ["case", isVisited, 0.55, 0.15],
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
            // Visited: a solid navy stamp. Not yet: a white dot ringed in blue. Selected: larger.
            "circle-color": ["case", isVisited, colors.navy, colors.background],
            "circle-radius": ["case", isSelected, 9, 6],
            "circle-stroke-color": ["case", isVisited, colors.background, colors.blue],
            "circle-stroke-width": 2,
          }}
        />
      </GeoJSONSource>
    </Map>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
