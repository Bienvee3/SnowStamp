import { Coordinate, Polygon, ProviderFailureError, ResortArea } from "@snowstamp/domain";

/** A GeoJSON geometry as PostGIS returns it from ST_AsGeoJSON. */
export interface GeoJsonGeometry {
  readonly type: string;
  readonly coordinates: number[][][][];
}

/** Turns a GeoJSON MultiPolygon into a resort area; any other geometry is corrupt data. */
export function toArea(geojson: GeoJsonGeometry): ResortArea {
  if (geojson.type !== "MultiPolygon") {
    throw new ProviderFailureError(`Expected a MultiPolygon, got ${geojson.type}`);
  }
  const polygons: Polygon[] = geojson.coordinates.map(([outer, ...holes]) => ({
    outer: (outer ?? []).map(([lon, lat]) => Coordinate.of(lon as number, lat as number)),
    holes: holes.map((ring) => ring.map(([lon, lat]) => Coordinate.of(lon as number, lat as number))),
  }));
  return ResortArea.of(polygons);
}
