// Equirectangular map space shared by the generated paths, the camera and the markers.
export const MAP_UNIT = 5;
export const MAP_NORTH = 84;
export const MAP_SOUTH = -58;
export const MAP_WIDTH = 360 * MAP_UNIT;
export const MAP_HEIGHT = (MAP_NORTH - MAP_SOUTH) * MAP_UNIT;

export function project(lon: number, lat: number): readonly [number, number] {
  return [(lon + 180) * MAP_UNIT, (MAP_NORTH - lat) * MAP_UNIT];
}
